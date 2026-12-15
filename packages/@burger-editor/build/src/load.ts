import type { RuntimeEntry } from './generate.js';

import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { clearConfigCache, ConfigFileError, resolveConfig } from '@burger-editor/file-io';

import { generateRuntimeEntry } from './generate.js';

/**
 * Options of the build plugins.
 * @example
 * ```ts
 * const options: BurgerEditorBuildOptions = { configPath: './burgereditor.config.js' };
 * ```
 */
export interface BurgerEditorBuildOptions {
	/**
	 * The config file, as `resolveConfig()` of `@burger-editor/file-io` takes it.
	 * Omitted, the `BGE_CONFIG` environment variable, then a search upward from
	 * the root of the build
	 */
	readonly configPath?: string;
}

/**
 * The directory of this package, which the modules of `@burger-editor/runtime`
 * resolve from: the generated code then uses the runtime this package depends
 * on, even when the project has not installed it itself.
 */
export const BUILD_PACKAGE_DIR = path.dirname(fileURLToPath(import.meta.url));

/**
 * What reading the config gave: the entry, or the error to report. Either way
 * `configPath` is the config file to watch when one is known, so a build that
 * failed on the config runs again once the file is fixed.
 */
export type RuntimeEntryLoad =
	| {
			readonly ok: true;
			readonly entry: RuntimeEntry;
			readonly configPath: string | null;
			/** The directory relative modules start from */
			readonly configDir: string;
	  }
	| { readonly ok: false; readonly error: unknown; readonly configPath: string | null };

/**
 * Read the config (afresh, so a changed file is read again) and generate the
 * entry.
 * @param root - the directory the search for the config starts from
 * @param options - the plugin options
 * @returns the entry, or the error, with the config file to watch
 */
export async function loadRuntimeEntry(
	root: string,
	options: BurgerEditorBuildOptions,
): Promise<RuntimeEntryLoad> {
	clearConfigCache();
	let resolved: Awaited<ReturnType<typeof resolveConfig>>;
	try {
		resolved = await resolveConfig(root, { configPath: options.configPath });
	} catch (error) {
		return {
			ok: false,
			error,
			configPath: error instanceof ConfigFileError ? error.configPath : null,
		};
	}
	const { config, configPath } = resolved;
	const configDir = configPath ? path.dirname(configPath) : root;
	try {
		return {
			ok: true,
			entry: generateRuntimeEntry(config.itemOptions, configDir),
			configPath,
			configDir,
		};
	} catch (error) {
		return { ok: false, error, configPath };
	}
}

/**
 * The files to watch for the entry: the config, and each module it names by an
 * absolute path (a relative specifier becomes one), so a module created after
 * the build failed to resolve it is picked up.
 * @param load - what reading the config gave
 * @returns the absolute paths
 */
export function watchedFiles(load: RuntimeEntryLoad): string[] {
	const files = load.configPath ? [load.configPath] : [];
	if (load.ok) {
		for (const { specifier, from } of load.entry.imports) {
			if (from === 'config' && path.isAbsolute(specifier)) {
				files.push(specifier);
			}
		}
	}
	return files;
}
