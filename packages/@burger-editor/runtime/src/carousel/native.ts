import type { CarouselPatternSetup } from '../types.js';

/**
 * The built-in `native` carousel pattern. It changes no DOM and no ARIA attribute:
 * moving, scrolling and the markers are the browser's own HTML and CSS
 * (`@burger-editor/css` draws `::scroll-button()` and `::scroll-marker`). It
 * returns an empty cleanup.
 *
 * Import it to run `native` on a page that sets up the runtime by hand; the runtime
 * imports no pattern by itself. A pattern that fills in what a browser lacks takes
 * over the name `native` with its own `module`.
 * @example
 * ```ts
 * import { initBurgerEditorRuntime } from '@burger-editor/runtime';
 * import native from '@burger-editor/runtime/carousel/native';
 *
 * initBurgerEditorRuntime({
 * 	carousel: { patterns: [{ name: 'native', label: 'ブラウザ標準', module: native }] },
 * });
 * ```
 */
const native: CarouselPatternSetup = () => () => {};

export default native;
