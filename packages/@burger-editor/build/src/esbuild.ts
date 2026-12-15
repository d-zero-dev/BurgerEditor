import type { BurgerEditorBuildOptions } from './load.js';
import type { Plugin } from 'esbuild';

import { isRuntimeSpecifier, RUNTIME_MODULE_ID } from './generate.js';
import { BUILD_PACKAGE_DIR, loadRuntimeEntry, watchedFiles } from './load.js';

export type { BurgerEditorBuildOptions } from './load.js';

const NAMESPACE = 'burger-editor';

/**
 * An esbuild plugin that turns `import 'virtual:burger-editor/runtime'` into the
 * runtime entry of a public page, generated from `burgereditor.config.*`: a
 * static import of each carousel pattern's module, and the initialization of
 * the document. A module the config names that does not resolve fails the
 * build. In watch mode, a change to the config file rebuilds.
 * @param options - where the config is
 * @returns the plugin
 * @example
 * ```ts
 * import { burgerEditor } from '@burger-editor/build/esbuild';
 * import { build } from 'esbuild';
 *
 * await build({ entryPoints: ['src/main.ts'], bundle: true, plugins: [burgerEditor()] });
 *
 * // src/main.ts
 * import 'virtual:burger-editor/runtime';
 * ```
 */
export function burgerEditor(options: BurgerEditorBuildOptions = {}): Plugin {
	return {
		name: 'burger-editor:runtime',
		setup(build) {
			const root = build.initialOptions.absWorkingDir ?? process.cwd();

			build.onResolve({ filter: /^virtual:burger-editor\/runtime$/ }, () => ({
				path: RUNTIME_MODULE_ID,
				namespace: NAMESPACE,
			}));

			// The runtime the generated code imports is the one this package depends on
			build.onResolve(
				{ filter: /^@burger-editor\/runtime(?:\/.*)?$/, namespace: NAMESPACE },
				async (args) => {
					const resolved = await build.resolve(args.path, {
						kind: args.kind,
						resolveDir: BUILD_PACKAGE_DIR,
					});
					if (resolved.errors.length > 0) {
						return { errors: resolved.errors };
					}
					const { path, external, namespace, sideEffects, suffix, pluginData } = resolved;
					return { path, external, namespace, sideEffects, suffix, pluginData };
				},
			);

			build.onLoad({ filter: /.*/, namespace: NAMESPACE }, async () => {
				const load = await loadRuntimeEntry(root, options);
				const watchFiles = watchedFiles(load);
				if (!load.ok) {
					return {
						errors: [
							{
								text:
									load.error instanceof Error ? load.error.message : String(load.error),
								detail: load.error,
							},
						],
						watchFiles,
					};
				}
				const { entry, configPath, configDir } = load;
				for (const { specifier, from } of entry.imports) {
					if (from !== 'config') {
						continue;
					}
					// Checked the way onResolve resolves it
					const resolved = await build.resolve(specifier, {
						kind: 'import-statement',
						resolveDir: isRuntimeSpecifier(specifier) ? BUILD_PACKAGE_DIR : configDir,
					});
					if (resolved.errors.length > 0) {
						return {
							errors: [
								{
									text: `[BurgerEditor] The carousel pattern module "${specifier}" in ${configPath ?? 'the config'} does not resolve`,
								},
							],
							watchFiles,
						};
					}
				}
				return {
					contents: entry.code,
					loader: 'js',
					// The modules the config names resolve as if the config file imported them
					resolveDir: configDir,
					watchFiles,
				};
			});
		},
	};
}
