/**
 * Runtime library for BurgerEditor generated content in the browser.
 * `initBurgerEditorRuntime()` sets up the carousels (with the patterns it is given)
 * and the image modals in a range and removes the block structures that are later
 * put into its items, and `getRuntimes()` lists the running runtimes.
 * The built-in carousel patterns are separate entry points
 * (`@burger-editor/runtime/carousel/native`), so a page bundles only those it uses.
 */

export { getRuntimes, initBurgerEditorRuntime } from './runtime.js';

export type { ImageModalConfig } from './image-modal/index.js';
export type {
	BurgerEditorRuntime,
	BurgerEditorRuntimeConfig,
	CarouselPatternConfig,
	CarouselPatternSetup,
	CarouselProps,
	CarouselRuntimeConfig,
} from './types.js';
