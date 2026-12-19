import type { BurgerEditorBuildOptions } from './load.js';
import type { Plugin } from 'vite';

import path from 'node:path';

import { isRuntimeSpecifier, RUNTIME_MODULE_ID } from './generate.js';
import { BUILD_PACKAGE_DIR, loadRuntimeEntry, watchedFiles } from './load.js';

export type { BurgerEditorBuildOptions } from './load.js';

const RESOLVED_ID = `\0${RUNTIME_MODULE_ID}`;

/**
 * A Vite plugin that turns `import 'virtual:burger-editor/runtime'` into the
 * runtime entry of a public page, generated from `burgereditor.config.*`: a
 * static import of each carousel pattern's module, and the initialization of
 * the document. A module the config names that does not resolve fails the
 * build.
 *
 * The generated module accepts no hot update: when the config file changes,
 * the module is invalidated and Vite reloads the page.
 * @param options - where the config is
 * @returns the plugin
 * @example
 * ```ts
 * // vite.config.ts
 * import { burgerEditor } from '@burger-editor/build/vite';
 *
 * export default { plugins: [burgerEditor()] };
 *
 * // the entry of the public page
 * import 'virtual:burger-editor/runtime';
 * ```
 */
export function burgerEditor(options: BurgerEditorBuildOptions = {}): Plugin {
	let root = process.cwd();
	// The modules the config names resolve as if the config file imported them
	let configImporter = path.join(root, 'index.js');
	return {
		name: 'burger-editor:runtime',
		configResolved(config) {
			root = config.root;
			configImporter = path.join(root, 'index.js');
		},
		async resolveId(source, importer) {
			if (source === RUNTIME_MODULE_ID) {
				return RESOLVED_ID;
			}
			if (importer !== RESOLVED_ID) {
				return null;
			}
			// The runtime the generated code imports is the one this package depends on
			const from = isRuntimeSpecifier(source)
				? path.join(BUILD_PACKAGE_DIR, 'vite.js')
				: configImporter;
			return await this.resolve(source, from, { skipSelf: true });
		},
		async load(id) {
			if (id !== RESOLVED_ID) {
				return null;
			}
			const load = await loadRuntimeEntry(root, options);
			for (const file of watchedFiles(load)) {
				this.addWatchFile(file);
			}
			if (!load.ok) {
				return this.error(load.error instanceof Error ? load.error : String(load.error));
			}
			const { entry, configPath, configDir } = load;
			configImporter = configPath ?? path.join(configDir, 'index.js');
			for (const { specifier, from } of entry.imports) {
				if (from !== 'config') {
					continue;
				}
				// Checked the way resolveId resolves it
				const resolved = await this.resolve(
					specifier,
					isRuntimeSpecifier(specifier)
						? path.join(BUILD_PACKAGE_DIR, 'vite.js')
						: configImporter,
					{ skipSelf: true },
				);
				if (!resolved) {
					this.error(
						`[BurgerEditor] The carousel pattern module "${specifier}" in ${configPath ?? 'the config'} does not resolve`,
					);
				}
			}
			return entry.code;
		},
	};
}
