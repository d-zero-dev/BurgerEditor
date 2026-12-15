import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import { JSDOM, VirtualConsole } from 'jsdom';

/**
 * A project in a temporary directory: `package.json` (which stops the search
 * for a config at the project), `burgereditor.config.js` unless `config` is
 * `null`, the entry of a public page that imports the generated runtime, and a
 * pattern module that records each carousel it sets up on `globalThis.calls`.
 * The project has no `node_modules`, so `@burger-editor/runtime` resolves only
 * because the plugins resolve it from the build package.
 * @param config - the source of `burgereditor.config.js` (its default export)
 */
export async function createProject(config: string | null) {
	const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'bge-build-'));
	await fs.writeFile(path.join(dir, 'package.json'), '{ "type": "module" }\n');
	if (config !== null) {
		await fs.writeFile(path.join(dir, 'burgereditor.config.js'), config);
	}
	await fs.writeFile(
		path.join(dir, 'main.js'),
		"import 'virtual:burger-editor/runtime';\n",
	);
	await fs.mkdir(path.join(dir, 'patterns'));
	await fs.writeFile(
		path.join(dir, 'patterns', 'cards.js'),
		[
			'export default ({ element, props }) => {',
			'\tglobalThis.calls.push({ pattern: props.pattern, id: element.id });',
			'\treturn () => {};',
			'};',
			'',
		].join('\n'),
	);
	return {
		dir,
		/**
		 * Rewrite the config. Its modification time moves on by a minute, so the
		 * change is seen even within the same millisecond
		 * @param source - the new source
		 */
		async writeConfig(source: string) {
			const file = path.join(dir, 'burgereditor.config.js');
			const { mtime } = await fs.stat(file).catch(() => ({ mtime: new Date() }));
			await fs.writeFile(file, source);
			const later = new Date(mtime.getTime() + 60_000);
			await fs.utimes(file, later, later);
		},
		async remove() {
			await fs.rm(dir, { recursive: true, force: true });
		},
	};
}

/**
 * The result of running a built script in a page.
 */
export interface PageRun {
	/** The carousels the pattern module set up */
	readonly calls: readonly { pattern: string; id: string }[];
	/** What the page passed to `console.warn` */
	readonly warnings: readonly string[];
}

/**
 * Run a built script in a page with two saved carousels, `a` of the `cards`
 * pattern and `b` of `native`.
 *
 * - `loading`: the script is a classic script in `<head>`, so it runs before the
 *   carousels are parsed; the result is read once the page has loaded
 * - `loaded`: the script runs after the page has loaded; the result is read
 *   right after it, without waiting for anything
 * @param script - the built bundle (IIFE)
 * @param when - when the script runs
 * @returns the carousels set up and the warnings
 */
export async function runInPage(
	script: string,
	when: 'loading' | 'loaded' = 'loading',
): Promise<PageRun> {
	const carousel = (id: string, pattern: string) =>
		`<div data-bgi="carousel" id="${id}"><div data-bge-pattern="${pattern}" data-bge-loop="none" style="--per-view: 1"><div data-bge-list></div></div></div>`;
	const body = `<body>${carousel('a', 'cards')}${carousel('b', 'native')}</body>`;
	const warnings: string[] = [];
	const virtualConsole = new VirtualConsole();
	virtualConsole.on('warn', (...args: unknown[]) => {
		warnings.push(args.map(String).join(' '));
	});
	if (when === 'loading') {
		const dom = new JSDOM(
			`<!doctype html><head><script>window.calls = [];</script><script>${script}</script></head>${body}`,
			{ runScripts: 'dangerously', virtualConsole },
		);
		await new Promise((resolve) => {
			dom.window.addEventListener('load', resolve, { once: true });
		});
		return {
			calls: [...(dom.window as unknown as { calls: PageRun['calls'] }).calls],
			warnings,
		};
	}
	const dom = new JSDOM(`<!doctype html>${body}`, {
		runScripts: 'outside-only',
		virtualConsole,
	});
	await new Promise((resolve) => {
		dom.window.addEventListener('load', resolve, { once: true });
	});
	const calls: { pattern: string; id: string }[] = [];
	Object.assign(dom.window, { calls });
	dom.window.eval(script);
	return { calls: [...calls], warnings };
}
