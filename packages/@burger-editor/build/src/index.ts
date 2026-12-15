/**
 * Build the BurgerEditor runtime of a public page from `burgereditor.config.*`.
 * The plugins are `@burger-editor/build/vite` and `@burger-editor/build/esbuild`;
 * this entry is the code generation they share, for another build tool.
 */
export type { RuntimeEntry, RuntimeEntryImport } from './generate.js';
export {
	generateRuntimeEntry,
	resolveBuildImport,
	RUNTIME_MODULE_ID,
	RuntimeEntryError,
} from './generate.js';
export type { BurgerEditorBuildOptions } from './load.js';
