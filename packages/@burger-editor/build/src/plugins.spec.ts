import type { BurgerEditorBuildOptions } from './load.js';

import fs from 'node:fs/promises';
import path from 'node:path';

import { build as esbuild, context as esbuildContext } from 'esbuild';
import { createServer, build as vite } from 'vite';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { createProject, runInPage } from './__tests__/fixture.js';
import { burgerEditor as esbuildPlugin } from './esbuild.js';
import { loadRuntimeEntry } from './load.js';
import { burgerEditor as vitePlugin } from './vite.js';

const CARDS_CONFIG = `export default {
	itemOptions: {
		carousel: {
			patterns: [{ name: 'cards', label: 'Cards', module: './patterns/cards.js' }, 'native'],
		},
	},
};
`;

/**
 * Bundle the project's `main.js` into one IIFE with Vite
 * @param dir - the project
 * @param alias - `resolve.alias`
 * @param options
 */
async function buildWithVite(
	dir: string,
	alias: Record<string, string> = {},
	options: BurgerEditorBuildOptions = {},
) {
	const output = await vite({
		root: dir,
		configFile: false,
		logLevel: 'silent',
		resolve: { alias },
		plugins: [vitePlugin(options)],
		build: {
			write: false,
			minify: false,
			lib: { entry: path.join(dir, 'main.js'), formats: ['iife'], name: 'page' },
		},
	});
	const [result] = Array.isArray(output) ? output : [output];
	if (!result || !('output' in result)) {
		throw new Error('Vite did not return the bundle');
	}
	const [chunk] = result.output;
	if (chunk?.type !== 'chunk') {
		throw new Error('Vite did not return a chunk');
	}
	return chunk.code;
}

/**
 * Bundle the project's `main.js` into one IIFE with esbuild
 * @param dir - the project
 * @param alias - `alias`
 * @param options - the plugin options
 */
async function buildWithEsbuild(
	dir: string,
	alias: Record<string, string> = {},
	options: BurgerEditorBuildOptions = {},
) {
	const result = await esbuild({
		absWorkingDir: dir,
		entryPoints: [path.join(dir, 'main.js')],
		bundle: true,
		write: false,
		format: 'iife',
		logLevel: 'silent',
		alias,
		plugins: [esbuildPlugin(options)],
	});
	const [file] = result.outputFiles;
	if (!file) {
		throw new Error('esbuild did not return the bundle');
	}
	return file.text;
}

let project: Awaited<ReturnType<typeof createProject>> | undefined;

afterEach(async () => {
	vi.unstubAllEnvs();
	await project?.remove();
	project = undefined;
});

const NATIVE_ONLY =
	"export default { itemOptions: { carousel: { patterns: ['native'] } } };\n";

describe.each([
	['Vite', buildWithVite],
	['esbuild', buildWithEsbuild],
])('the %s plugin', (_, bundle) => {
	test('builds a page that sets up each carousel with the module of its saved pattern', async () => {
		project = await createProject(CARDS_CONFIG);

		const { calls } = await runInPage(await bundle(project.dir));

		// The objects come from the page's realm, so their prototype is not this realm's
		expect(calls).toEqual([{ pattern: 'cards', id: 'a' }]);
	});

	test('waits for DOMContentLoaded when it runs in <head>, before the carousels are parsed', async () => {
		project = await createProject(CARDS_CONFIG);

		const { calls } = await runInPage(await bundle(project.dir), 'loading');

		expect(calls).toEqual([{ pattern: 'cards', id: 'a' }]);
	});

	test('sets up the carousels at once when it runs after the page has loaded', async () => {
		project = await createProject(CARDS_CONFIG);

		const { calls } = await runInPage(await bundle(project.dir), 'loaded');

		expect(calls).toEqual([{ pattern: 'cards', id: 'a' }]);
	});

	test('registers native with its module, so a native carousel starts without a warning', async () => {
		project = await createProject(CARDS_CONFIG);

		const { warnings } = await runInPage(await bundle(project.dir));

		expect(warnings).toStrictEqual([]);
	});

	test('includes only the modules of the configured patterns', async () => {
		project = await createProject(NATIVE_ONLY);

		const code = await bundle(project.dir);
		const { calls, warnings } = await runInPage(code);

		expect(code).not.toContain('globalThis.calls');
		expect(calls).toStrictEqual([]);
		// Only the cards carousel, whose pattern is not registered, is warned about
		expect(warnings).toHaveLength(1);
		expect(warnings[0]).toContain('"cards"');
	});

	test('imports every built-in pattern when there is no config file', async () => {
		project = await createProject(null);

		const { calls, warnings } = await runInPage(await bundle(project.dir));

		expect(calls).toStrictEqual([]);
		expect(warnings).toHaveLength(1);
		expect(warnings[0]).toContain('"cards"');
	});

	test('reads the config file named by configPath', async () => {
		project = await createProject(NATIVE_ONLY);
		await fs.writeFile(path.join(project.dir, 'site.config.js'), CARDS_CONFIG);

		const code = await bundle(
			project.dir,
			{},
			{
				configPath: path.join(project.dir, 'site.config.js'),
			},
		);

		const { calls } = await runInPage(code);

		expect(calls).toEqual([{ pattern: 'cards', id: 'a' }]);
	});

	test('reads the config file named by BGE_CONFIG', async () => {
		project = await createProject(NATIVE_ONLY);
		await fs.writeFile(path.join(project.dir, 'site.config.js'), CARDS_CONFIG);
		vi.stubEnv('BGE_CONFIG', path.join(project.dir, 'site.config.js'));

		const code = await bundle(project.dir);

		const { calls } = await runInPage(code);

		expect(calls).toEqual([{ pattern: 'cards', id: 'a' }]);
	});

	test('resolves a module through the aliases of the build', async () => {
		project = await createProject(
			"export default { itemOptions: { carousel: { patterns: [{ name: 'cards', label: 'Cards', module: 'cards-alias' }] } } };\n",
		);

		const code = await bundle(project.dir, {
			'cards-alias': path.join(project.dir, 'patterns', 'cards.js'),
		});

		const { calls } = await runInPage(code);

		expect(calls).toEqual([{ pattern: 'cards', id: 'a' }]);
	});

	test('bundles one runtime when a pattern module imports the runtime too', async () => {
		project = await createProject(
			"export default { itemOptions: { carousel: { patterns: [{ name: 'cards', label: 'Cards', module: './patterns/derived.js' }, 'native'] } } };\n",
		);
		const modules = path.join(project.dir, 'node_modules', '@burger-editor');
		await fs.mkdir(modules, { recursive: true });
		await fs.symlink(
			path.resolve(import.meta.dirname, '../../runtime'),
			path.join(modules, 'runtime'),
			'dir',
		);
		await fs.writeFile(
			path.join(project.dir, 'patterns', 'derived.js'),
			[
				"import native from '@burger-editor/runtime/carousel/native';",
				'export default (context) => {',
				'\tglobalThis.calls.push({ pattern: context.props.pattern, id: context.element.id });',
				'\treturn native(context);',
				'};',
				'',
			].join('\n'),
		);

		const code = await bundle(project.dir);

		expect(code.split('@burger-editor/runtime/registry')).toHaveLength(2);
		const { calls } = await runInPage(code);

		expect(calls).toEqual([{ pattern: 'cards', id: 'a' }]);
	});

	test('resolves a module of the config that is an entry of the runtime from the build package', async () => {
		project = await createProject(
			"export default { itemOptions: { carousel: { patterns: [{ name: 'native', label: 'N', module: '@burger-editor/runtime/carousel/native', override: true }] } } };\n",
		);

		const { calls, warnings } = await runInPage(await bundle(project.dir));

		expect(calls).toStrictEqual([]);
		expect(warnings).toHaveLength(1);
		expect(warnings[0]).toContain('"cards"');
	});

	test('fails the build when a module of the config does not resolve', async () => {
		project = await createProject(
			"export default { itemOptions: { carousel: { patterns: [{ name: 'cards', label: 'Cards', module: './missing.js' }] } } };\n",
		);

		await expect(bundle(project.dir)).rejects.toThrow(
			`The carousel pattern module "${path.join(project.dir, 'missing.js')}" in ${path.join(project.dir, 'burgereditor.config.js')} does not resolve`,
		);
	});

	test('fails the build when a built-in name is replaced without override: true', async () => {
		project = await createProject(
			"export default { itemOptions: { carousel: { patterns: [{ name: 'native', label: 'N', module: './patterns/cards.js' }] } } };\n",
		);

		await expect(bundle(project.dir)).rejects.toThrow('set override: true');
	});

	test('fails the build when a module is a function', async () => {
		project = await createProject(
			"export default { itemOptions: { carousel: { patterns: [{ name: 'cards', label: 'Cards', module: () => () => {} }] } } };\n",
		);

		await expect(bundle(project.dir)).rejects.toThrow('which a build cannot import');
	});

	test('fails the build when a pattern that is not built-in has no module', async () => {
		project = await createProject(
			"export default { itemOptions: { carousel: { patterns: [{ name: 'cards', label: 'Cards' }] } } };\n",
		);

		await expect(bundle(project.dir)).rejects.toThrow(
			'"cards" is not a built-in pattern, so it needs a module',
		);
	});

	test('fails the build when the patterns list is empty', async () => {
		project = await createProject(
			'export default { itemOptions: { carousel: { patterns: [] } } };\n',
		);

		await expect(bundle(project.dir)).rejects.toThrow('must have at least one pattern');
	});
});

test('the Vite plugin resolves a module through an alias that is not a bare name', async () => {
	project = await createProject(
		"export default { itemOptions: { carousel: { patterns: [{ name: 'cards', label: 'Cards', module: '@cards' }] } } };\n",
	);

	const code = await buildWithVite(project.dir, {
		'@cards': path.join(project.dir, 'patterns', 'cards.js'),
	});

	const { calls } = await runInPage(code);

	expect(calls).toEqual([{ pattern: 'cards', id: 'a' }]);
});

test('reads the config again, so a changed config file changes the entry', async () => {
	project = await createProject(CARDS_CONFIG);
	const before = await loadRuntimeEntry(project.dir, {});

	await project.writeConfig(NATIVE_ONLY);
	const after = await loadRuntimeEntry(project.dir, {});

	if (!before.ok || !after.ok) {
		throw new Error('the config did not load');
	}
	expect(before.entry.imports).toHaveLength(3);
	expect(after.entry.imports.map((entry) => entry.specifier)).toStrictEqual([
		'@burger-editor/runtime',
		'@burger-editor/runtime/carousel/native',
	]);
});

test('the esbuild plugin builds again in watch mode when a config that failed the build is fixed', async () => {
	project = await createProject(
		"export default { itemOptions: { carousel: { patterns: [{ name: 'native', label: 'N', module: './patterns/cards.js' }] } } };\n",
	);
	const results: { errors: number; code: string }[] = [];
	let notify = () => {};
	const ctx = await esbuildContext({
		absWorkingDir: project.dir,
		entryPoints: [path.join(project.dir, 'main.js')],
		bundle: true,
		write: false,
		format: 'iife',
		logLevel: 'silent',
		plugins: [
			esbuildPlugin(),
			{
				name: 'record',
				setup(build) {
					build.onEnd((result) => {
						results.push({
							errors: result.errors.length,
							code: result.outputFiles?.[0]?.text ?? '',
						});
						notify();
					});
				},
			},
		],
	});
	const next = (count: number) =>
		new Promise<void>((resolve) => {
			notify = () => {
				if (results.length >= count) resolve();
			};
			notify();
		});
	try {
		await ctx.watch();
		await next(1);

		await project.writeConfig(
			"export default { itemOptions: { carousel: { patterns: [{ name: 'native', label: 'N', module: './patterns/cards.js', override: true }] } } };\n",
		);
		await next(2);
	} finally {
		await ctx.dispose();
	}

	expect(results.map((result) => result.errors)).toStrictEqual([1, 0]);
	expect(results[1]?.code).toContain('globalThis.calls');
});

test('the Vite plugin makes the config file a dependency of the generated module, so a change to it reloads the page', async () => {
	project = await createProject(CARDS_CONFIG);
	const server = await createServer({
		root: project.dir,
		configFile: false,
		logLevel: 'silent',
		appType: 'custom',
		server: { middlewareMode: true, ws: false, watch: null },
		plugins: [vitePlugin()],
	});
	try {
		await server.transformRequest('virtual:burger-editor/runtime');
		const configFile = path.join(project.dir, 'burgereditor.config.js');
		const graph = server.environments.client.moduleGraph;
		const importers = [...(graph.getModulesByFile(configFile) ?? [])].flatMap((module) =>
			[...module.importers].map((importer) => importer.id),
		);

		expect(importers).toStrictEqual(['\0virtual:burger-editor/runtime']);
	} finally {
		await server.close();
	}
});

test('the Vite plugin builds again in watch mode when a config that failed the build is fixed', async () => {
	project = await createProject(
		'export default { itemOptions: { carousel: { patterns: [] } } };\n',
	);
	const watcher = await vite({
		root: project.dir,
		configFile: false,
		logLevel: 'silent',
		plugins: [vitePlugin()],
		build: {
			write: false,
			watch: {},
			lib: { entry: path.join(project.dir, 'main.js'), formats: ['iife'], name: 'page' },
		},
	});
	if (!('on' in watcher)) {
		throw new Error('Vite did not return a watcher');
	}
	const events: string[] = [];
	let notify = () => {};
	watcher.on('event', (event) => {
		if (event.code === 'ERROR' || event.code === 'BUNDLE_END') {
			events.push(event.code);
			if ('result' in event) {
				void event.result?.close();
			}
			notify();
		}
	});
	const next = (count: number) =>
		new Promise<void>((resolve) => {
			notify = () => {
				if (events.length >= count) resolve();
			};
			notify();
		});
	try {
		await next(1);
		await project.writeConfig(NATIVE_ONLY);
		await next(2);
	} finally {
		await watcher.close();
	}

	expect(events).toStrictEqual(['ERROR', 'BUNDLE_END']);
});
