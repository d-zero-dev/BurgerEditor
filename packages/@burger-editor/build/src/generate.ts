import type { BurgerEditorConfigUserSettings } from '@burger-editor/file-io';

import path from 'node:path';

import { resolveCarouselPatterns } from '@burger-editor/blocks';

/**
 * The id a public page imports to get the generated runtime entry.
 * @example
 * ```ts
 * import 'virtual:burger-editor/runtime';
 * ```
 */
export const RUNTIME_MODULE_ID = 'virtual:burger-editor/runtime';

/**
 * The module of each built-in pattern, by name. The names are those of
 * `BUILT_IN_CAROUSEL_PATTERNS` in `@burger-editor/blocks`; each module is an
 * entry of `@burger-editor/runtime`. A test keeps the three in step.
 */
export const BUILT_IN_PATTERN_MODULES: Readonly<Record<string, string>> = {
	native: '@burger-editor/runtime/carousel/native',
};

/**
 * One import of the generated entry.
 * @example
 * ```ts
 * const imported: RuntimeEntryImport = {
 * 	specifier: '@burger-editor/runtime/carousel/native',
 * 	from: 'build',
 * };
 * ```
 */
export interface RuntimeEntryImport {
	/** The specifier the generated code imports, as it appears there */
	readonly specifier: string;
	/**
	 * `'build'`: a module of `@burger-editor/runtime`, resolved from this package
	 * so the version matches it. `'config'`: a `module` of the config, resolved
	 * from the config file (a relative one is already an absolute path)
	 */
	readonly from: 'build' | 'config';
}

/**
 * The generated entry and what it imports.
 * @example
 * ```ts
 * const entry: RuntimeEntry = { code: '…', imports: [] };
 * ```
 */
export interface RuntimeEntry {
	/** The source of the entry module (ES module, JavaScript) */
	readonly code: string;
	/** Each import of `code`, in its order; the first is `@burger-editor/runtime` */
	readonly imports: readonly RuntimeEntryImport[];
}

/**
 * A config the build cannot turn into static imports.
 * @example
 * ```ts
 * if (error instanceof RuntimeEntryError) console.error(error.message);
 * ```
 */
export class RuntimeEntryError extends Error {
	override name = 'RuntimeEntryError';
}

const RUNTIME = '@burger-editor/runtime';

/**
 * Resolve an import of the generated code whose `from` is `'build'` the way the
 * plugins do: from this package, so it is the `@burger-editor/runtime` this
 * package depends on. For a build tool without a plugin.
 * @param specifier - the `specifier` of a {@link RuntimeEntryImport} from `'build'`
 * @returns the `file:` URL of the module
 * @example
 * ```ts
 * const { imports } = generateRuntimeEntry(config.itemOptions, configDir);
 * for (const { specifier, from } of imports) {
 * 	if (from === 'build') console.log(resolveBuildImport(specifier));
 * }
 * ```
 */
export function resolveBuildImport(specifier: string): string {
	return import.meta.resolve(specifier);
}

/**
 * Whether a specifier names `@burger-editor/runtime` or one of its entries,
 * which the generated code imports from this package
 * @param specifier - an import specifier
 * @returns `true` for the runtime
 */
export function isRuntimeSpecifier(specifier: string): boolean {
	return specifier === RUNTIME || specifier.startsWith(`${RUNTIME}/`);
}

type CarouselPatterns = NonNullable<
	NonNullable<BurgerEditorConfigUserSettings['itemOptions']>['carousel']
>['patterns'];

/**
 * Generate the code of the runtime entry of a public page from the carousel
 * options of a config: a static import of each pattern's module, the
 * registration of the patterns, and the initialization of the document (when
 * the document is still loading, at `DOMContentLoaded`).
 *
 * The patterns are resolved as the editor resolves them, so the page runs
 * exactly the patterns the editor offers. A built-in name without `module`
 * imports the built-in module; a `module` string is imported as written, a
 * relative one (`./`, `../`) from the directory of the config file. A
 * function `module` cannot be written as a static import, so it is an error
 * here: pass the function to `initBurgerEditorRuntime()` by hand instead. A
 * `module` that takes over a built-in name needs `override: true`.
 * @param itemOptions - `itemOptions` of the config, as written
 * @param configDir - the directory of the config file, which relative modules start from
 * @returns the code and its imports, for the plugin to check each one resolves
 * @throws {RuntimeEntryError} when the config cannot be built
 * @example
 * ```ts
 * const { code } = generateRuntimeEntry(
 * 	{ carousel: { patterns: ['native', { name: 'cards', label: 'Cards', module: './cards.js' }] } },
 * 	'/project',
 * );
 * ```
 */
export function generateRuntimeEntry(
	itemOptions: BurgerEditorConfigUserSettings['itemOptions'],
	configDir: string,
): RuntimeEntry {
	const written = itemOptions?.carousel?.patterns;
	const resolved = resolvePatterns(written);

	const imports: RuntimeEntryImport[] = [{ specifier: RUNTIME, from: 'build' }];
	const lines: string[] = [];
	const entries: string[] = [];
	for (const [index, pattern] of resolved.entries()) {
		const entry = written?.[index];
		const where = `itemOptions.carousel.patterns[${index}]`;
		const module = typeof entry === 'object' ? (entry.module as unknown) : undefined;
		const builtIn = BUILT_IN_PATTERN_MODULES[pattern.name];
		let imported: RuntimeEntryImport;
		if (module === undefined) {
			if (builtIn === undefined) {
				throw new RuntimeEntryError(
					`${where}: "${pattern.name}" is not a built-in pattern, so it needs a module`,
				);
			}
			imported = { specifier: builtIn, from: 'build' };
		} else if (typeof module === 'string') {
			if (builtIn !== undefined && (entry as { override?: unknown }).override !== true) {
				throw new RuntimeEntryError(
					`${where}: "${pattern.name}" is a built-in pattern; set override: true to replace it with ${module}`,
				);
			}
			imported = { specifier: fromConfig(module, configDir), from: 'config' };
		} else {
			throw new RuntimeEntryError(
				`${where}: the module of "${pattern.name}" is a function, which a build cannot import; give a module specifier, or pass the function to initBurgerEditorRuntime() without the build plugin`,
			);
		}
		imports.push(imported);
		lines.push(`import pattern${index} from ${JSON.stringify(imported.specifier)};`);
		entries.push(
			`{ name: ${JSON.stringify(pattern.name)}, label: ${JSON.stringify(pattern.label)}, module: pattern${index} }`,
		);
	}

	const code = [
		`import { initBurgerEditorRuntime } from ${JSON.stringify(RUNTIME)};`,
		...lines,
		'',
		`const patterns = [${entries.join(', ')}];`,
		'const start = () => {',
		'\tinitBurgerEditorRuntime({ carousel: { patterns } });',
		'};',
		"if (document.readyState === 'loading') {",
		"\tdocument.addEventListener('DOMContentLoaded', start, { once: true });",
		'} else {',
		'\tstart();',
		'}',
		'',
	].join('\n');
	return { code, imports };
}

/**
 * The patterns as the editor resolves them, with the error as this package's
 * @param written - `itemOptions.carousel.patterns`, as written
 */
function resolvePatterns(written: CarouselPatterns) {
	try {
		return resolveCarouselPatterns(written).patterns;
	} catch (error) {
		throw new RuntimeEntryError(error instanceof Error ? error.message : String(error), {
			cause: error,
		});
	}
}

/**
 * A relative specifier as an absolute path from the config file's directory;
 * any other specifier (a package name, an alias) as written, for the build
 * tool to resolve
 * @param specifier - the `module` of the config
 * @param configDir - the directory of the config file
 */
function fromConfig(specifier: string, configDir: string): string {
	return specifier.startsWith('./') || specifier.startsWith('../')
		? path.resolve(configDir, specifier)
		: specifier;
}
