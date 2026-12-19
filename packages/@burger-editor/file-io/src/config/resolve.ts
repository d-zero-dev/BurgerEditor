import type {
	BurgerEditorConfig,
	BurgerEditorConfigUserSettings,
	BurgerEditorFileDirConfig,
	BurgerEditorFileDirUserSettings,
	FileDirSettings,
} from '../types.js';
import type { CarouselItemOptions } from '@burger-editor/core';

import fs from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import {
	BUILT_IN_CAROUSEL_PATTERNS,
	defaultCatalog,
	resolveCarouselPatterns,
} from '@burger-editor/blocks';
import { cosmiconfig, defaultLoaders, type Loader } from 'cosmiconfig';

// cosmiconfig 9's default `searchStrategy: 'none'` only checks the passed
// directory and refuses to walk up. We want the canonical "find the project
// config no matter where the agent invoked the CLI from" behaviour, which is
// `searchStrategy: 'project'` — walk up until the first ancestor containing
// `package.json` (then check that ancestor too).
//
// A JavaScript or TypeScript config is read with its own loader, so a changed
// file is read again in the same process (a dev server or a watch build reads the
// config each time it builds): cosmiconfig's loader `import()`s it, and Node
// keeps the first module of a URL, and the first `module.exports` of a file, for good.
// Why not free the old module: Node has no way to unload an ES module, so each
// change of the config leaves one module behind for the life of the process; a
// config changes a few times in a dev session, so that is accepted.
const explorer = cosmiconfig('burgereditor', {
	searchStrategy: 'project',
	loaders: {
		// The other formats (JSON, YAML, `package.json`) keep cosmiconfig's loader,
		// and a failure names the file all the same
		...Object.fromEntries(
			Object.entries(defaultLoaders).map(([extension, loader]) => [
				extension,
				namingFile(loader),
			]),
		),
		...Object.fromEntries(
			['.js', '.mjs', '.cjs', '.ts', '.mts', '.cts'].map((extension) => [
				extension,
				namingFile(loadFreshModule),
			]),
		),
	},
});

const require = createRequire(import.meta.url);

/**
 * Load a config as of its last change, the way cosmiconfig loads it (`import()`,
 * and `require()` when that fails). The URL carries the modification time, so
 * an unchanged file keeps its module and a changed one is evaluated again; a
 * CommonJS file (which `import()` also reads through the require cache) is
 * dropped from that cache first. A module the config imports is not read again.
 * @param filepath - the config file
 * @returns the default export (`module.exports` for CommonJS)
 */
async function loadFreshModule(filepath: string): Promise<unknown> {
	const real = await fs.realpath(filepath);
	const { mtimeMs } = await fs.stat(real);
	delete require.cache[real];
	try {
		const module = (await import(`${pathToFileURL(real).href}?mtime=${mtimeMs}`)) as {
			default?: unknown;
		};
		return module.default;
	} catch (error) {
		try {
			delete require.cache[real];
			return require(real) as unknown;
		} catch {
			throw error;
		}
	}
}

/**
 * Wrap a loader so whatever it throws names the file it was loading
 * @param loader - a cosmiconfig loader
 * @returns the loader, throwing {@link ConfigFileError}
 */
function namingFile(loader: Loader): Loader {
	return async (filepath, content) => {
		try {
			return await loader(filepath, content);
		} catch (error) {
			throw error instanceof ConfigFileError
				? error
				: new ConfigFileError(filepath, error);
		}
	};
}

// Read here rather than by each entry point so `local`, `cli` and
// `mcp-server` all honor it through the one resolver they share — an agent
// process launched from the project root then lands on the same config file
// as the `local` server it talks to.
const CONFIG_PATH_ENV = 'BGE_CONFIG';

export interface ResolvedConfig {
	readonly config: BurgerEditorConfig;
	readonly configPath: string | null;
}

/**
 * Options for {@link resolveConfig}.
 * @example
 * ```ts
 * const options: ResolveConfigOptions = { configPath: './burgereditor.child.config.js' };
 * ```
 */
export interface ResolveConfigOptions {
	/**
	 * A config file to load directly instead of searching, under any file
	 * name whose extension cosmiconfig has a loader for (`.js`, `.mjs`,
	 * `.cjs`, `.ts`, `.json`, `.yaml`, …). A relative path resolves against `process.cwd()`;
	 * relative paths *inside* the config keep resolving against the config
	 * file's own directory. Omitted, the `BGE_CONFIG` environment variable is
	 * used the same way; with neither, the directory search runs.
	 */
	readonly configPath?: string;
}

/**
 * A config file that was found but cannot be used: it does not exist or is not
 * a file (when named explicitly), it throws when it is loaded, or its settings
 * are refused. The message is that of the error it wraps (`cause`); the path
 * lets a long-lived process keep watching the file, so a fix is picked up.
 * @example
 * ```ts
 * import { ConfigFileError, resolveConfig } from '@burger-editor/file-io';
 *
 * try {
 * 	await resolveConfig();
 * } catch (error) {
 * 	if (error instanceof ConfigFileError) {
 * 		watcher.add(error.configPath);
 * 	}
 * 	throw error;
 * }
 * ```
 */
export class ConfigFileError extends Error {
	/** The absolute path of the config file */
	readonly configPath: string;

	/**
	 * @param configPath - the absolute path of the config file
	 * @param cause - what went wrong; its message becomes the message
	 */
	constructor(configPath: string, cause: unknown) {
		super(cause instanceof Error ? cause.message : String(cause), { cause });
		this.name = 'ConfigFileError';
		this.configPath = configPath;
	}
}

/**
 * Drop cosmiconfig's load and search caches, so the next `resolveConfig()`
 * searches again and reads the config file again. The shared explorer memoizes
 * per-directory hits, which suits a CLI run but not tests (a "no config found
 * at X" entry survives into a case that creates a config under X) or a
 * long-lived process that reacts to edits of the config (a dev server, a watch
 * build). A JavaScript or TypeScript config is evaluated again only when it
 * changed since it was last read; a module the config imports is not read again.
 * @example
 * ```ts
 * import { clearConfigCache, resolveConfig } from '@burger-editor/file-io';
 *
 * watcher.on('change', async () => {
 * 	clearConfigCache();
 * 	const { config } = await resolveConfig();
 * 	rebuild(config);
 * });
 * ```
 */
export function clearConfigCache(): void {
	explorer.clearCaches();
}

/**
 * Locate the user's BurgerEditor config and merge it with defaults.
 *
 * The file is taken from, in order: `options.configPath`, the `BGE_CONFIG`
 * environment variable, or a cosmiconfig search for
 * `burgereditor.config.{js,mjs,ts,cjs}` walking up from `searchFrom`
 * (defaults to `process.cwd()`). An explicitly named file must exist — it
 * rejects instead of falling back to defaults, which would otherwise boot
 * with `documentRoot` set to the working directory. A search that finds
 * nothing still resolves to the defaults.
 * @param searchFrom directory to start the search from; ignored when a config file is named explicitly
 * @param options see {@link ResolveConfigOptions}
 * @returns the merged config, and the path of the file it came from (`null` when the search found none)
 * @example
 * ```ts
 * // Search upward from the working directory
 * const { config, configPath } = await resolveConfig();
 *
 * // Load a specific file (e.g. a sub-site sharing the repository)
 * const child = await resolveConfig(undefined, {
 * 	configPath: './burgereditor.child.config.js',
 * });
 * console.log(child.config.documentRoot);
 * ```
 */
export async function resolveConfig(
	searchFrom?: string,
	options: ResolveConfigOptions = {},
): Promise<ResolvedConfig> {
	const res = await findUserConfig(searchFrom, options.configPath);

	const userConfig: BurgerEditorConfigUserSettings = res?.config ?? {};
	const rootDir = path.dirname(res?.filepath ?? '') || (searchFrom ?? process.cwd());

	const documentRoot = toAbsolutePath(userConfig.documentRoot, rootDir) || rootDir;
	const assetsRoot = toAbsolutePath(userConfig.assetsRoot, rootDir) || documentRoot;

	const filesDir = fileDirs(userConfig.filesDir ?? {}, assetsRoot);

	// The config is read through here, so a patterns list the editor cannot use
	// fails once, at boot, with the path of the setting, instead of surfacing in
	// each consumer
	const carouselPatterns = userConfig.itemOptions?.carousel?.patterns;
	try {
		resolveCarouselPatterns(carouselPatterns);
		assertCustomPatternsHaveModule(carouselPatterns);
	} catch (error) {
		throw res ? new ConfigFileError(res.filepath, error) : error;
	}

	const config: BurgerEditorConfig = {
		version: userConfig.version ?? '0.0.0-unknown',
		port: userConfig.port ?? 5255,
		host: userConfig.host ?? 'localhost',
		documentRoot,
		assetsRoot,
		lang: userConfig.lang ?? 'en',
		stylesheets: userConfig.stylesheets ?? [],
		classList: userConfig.classList ?? [],
		filesDir,
		editableArea: userConfig.editableArea ?? null,
		indexFileName: userConfig.indexFileName ?? 'index.html',
		newFileContent: userConfig.newFileContent?.trim() ?? '',
		catalog: userConfig.catalog ?? defaultCatalog,
		enableImportBlock: userConfig.enableImportBlock ?? true,
		sampleImagePath:
			userConfig.sampleImagePath ??
			((filesDir.image.clientPath + '/' + 'sample.png') as `/${string}`),
		sampleFilePath:
			userConfig.sampleFilePath ??
			((filesDir.other.clientPath + '/' + 'sample.pdf') as `/${string}`),
		googleMapsApiKey: userConfig.googleMapsApiKey ?? null,
		// The default when omitted lives in the image item, so filling it here too
		// would define it twice.
		mediaQueries: userConfig.mediaQueries,
		open: userConfig.open ?? true,
		healthCheck: {
			enabled: true,
			interval: 10_000,
			retryCount: 3,
			...userConfig.healthCheck,
		},
		experimental: userConfig.experimental,
		itemOptions: userConfig.itemOptions,
		virtualTree: {
			enabled: userConfig.virtualTree?.enabled ?? false,
			pathKey: userConfig.virtualTree?.pathKey ?? 'path',
		},
		agent: {
			enabled: userConfig.agent?.enabled ?? true,
		},
	};

	return { config, configPath: res?.filepath ?? null };
}

/**
 * Load the explicitly named config file, or search when none is named.
 * @param searchFrom
 * @param configPath
 */
async function findUserConfig(searchFrom: string | undefined, configPath?: string) {
	const fromEnv = process.env[CONFIG_PATH_ENV];
	const named = configPath || fromEnv;
	if (!named) {
		return await explorer.search(searchFrom);
	}
	const filepath = path.resolve(named);
	const origin = configPath ? '' : ` (from ${CONFIG_PATH_ENV}=${fromEnv})`;
	// Checked up front rather than by matching cosmiconfig's read error: an
	// ENOENT thrown by code *inside* the config would be indistinguishable,
	// and a directory surfaces as a bare EISDIR without the path. Only a
	// missing path is translated; any other stat failure (EACCES, …) keeps
	// its own message instead of being reported as "not found".
	const stat = await fs.stat(filepath).catch((error: NodeJS.ErrnoException) => {
		if (error.code === 'ENOENT' || error.code === 'ENOTDIR') {
			return null;
		}
		throw new ConfigFileError(filepath, error);
	});
	if (!stat) {
		throw new ConfigFileError(
			filepath,
			new Error(`Config file not found: ${filepath}${origin}`),
		);
	}
	if (!stat.isFile()) {
		throw new ConfigFileError(
			filepath,
			new Error(`Config path is not a file: ${filepath}${origin}`),
		);
	}
	return await explorer.load(filepath);
}

/**
 *
 * @param dir
 * @param rootDir
 */
function toAbsolutePath(dir: string | undefined, rootDir: string): string | null {
	if (!dir) return null;
	if (path.isAbsolute(dir)) return dir;
	return path.resolve(rootDir, dir);
}

/**
 *
 * @param settings
 * @param assetsRoot
 */
function fileDirs(
	settings: string | FileDirSettings | BurgerEditorFileDirUserSettings,
	assetsRoot: string,
): BurgerEditorFileDirConfig {
	/**
	 *
	 * @param s
	 * @param base
	 */
	function _dir(s: string | FileDirSettings, base: string) {
		if (typeof s === 'string') {
			const serverPath = toAbsolutePath(path.join(base, s), base) || path.join(base, s);
			const clientPath = `/${path.relative(base, serverPath)}` as const;
			return { serverPath, clientPath };
		}
		const serverPath =
			toAbsolutePath(s.serverPath, base) || path.resolve(base, s.serverPath);
		return { serverPath, clientPath: s.clientPath };
	}

	if (typeof settings === 'string') {
		const paths = _dir(settings, assetsRoot);
		return { image: paths, pdf: paths, video: paths, audio: paths, other: paths };
	}
	if ('clientPath' in settings) {
		const paths = _dir(settings, assetsRoot);
		return { image: paths, pdf: paths, video: paths, audio: paths, other: paths };
	}
	const other = _dir(settings.other ?? '', assetsRoot);
	return {
		image: settings.image ? _dir(settings.image, assetsRoot) : other,
		pdf: settings.pdf ? _dir(settings.pdf, assetsRoot) : other,
		video: settings.video ? _dir(settings.video, assetsRoot) : other,
		audio: settings.audio ? _dir(settings.audio, assetsRoot) : other,
		other,
	};
}

/**
 * A pattern that is not built-in is only a name and a label until it has a
 * `module`, so the editor would offer one that nothing can set up. This is
 * checked here, where the config file is read as written: the resolved list
 * `/config.json` carries has no `module`.
 * @param patterns - `itemOptions.carousel.patterns` as written; already validated
 * @throws {Error} when an object entry whose name is not a built-in pattern has no `module`
 * @example
 * ```ts
 * assertCustomPatternsHaveModule(['native', { name: 'cards', label: 'Cards', module: './cards.js' }]);
 * ```
 */
function assertCustomPatternsHaveModule(patterns: CarouselItemOptions['patterns']): void {
	for (const [index, entry] of (patterns ?? []).entries()) {
		if (typeof entry === 'string' || entry.module !== undefined) {
			continue;
		}
		if (BUILT_IN_CAROUSEL_PATTERNS.some((pattern) => pattern.name === entry.name)) {
			continue;
		}
		throw new Error(
			`itemOptions.carousel.patterns[${index}]: "${entry.name}" is not a built-in pattern, so it needs a module`,
		);
	}
}
