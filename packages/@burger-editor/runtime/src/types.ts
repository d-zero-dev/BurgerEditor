import type { ImageModalConfig } from './image-modal/index.js';

/**
 * The values of one carousel that a pattern receives. The runtime reads them from
 * the saved HTML: `data-bge-pattern`, `data-bge-autoplay`, `data-bge-loop`,
 * `data-bge-slides-per-move` and `data-bge-accessible-name` of the carousel's
 * wrapper, and `--per-view` of its `style`. A missing or invalid value becomes the
 * default (`autoplay: false`, `loop: 'none'`, `slidesPerView: 1`,
 * `slidesPerMove: 1`, `accessibleName: ''`), since saved HTML can be edited by hand.
 *
 * The same shape as `CarouselProps` of `@burger-editor/core`: the runtime is loaded
 * on its own on published pages and depends on no other package, so it declares it.
 * @example
 * ```ts
 * const props: CarouselProps = {
 * 	pattern: 'native',
 * 	autoplay: false,
 * 	loop: 'none',
 * 	slidesPerView: 2.5,
 * 	slidesPerMove: 1,
 * 	accessibleName: '',
 * };
 * ```
 */
export interface CarouselProps {
	/** The name of the pattern applied to the carousel */
	readonly pattern: string;
	readonly autoplay: boolean;
	/**
	 * Passed to the pattern as saved. A pattern that does not support a value decides
	 * what to do instead; the runtime never turns it into `'none'`
	 */
	readonly loop: 'none' | 'infinite' | 'rewind';
	/**
	 * The saved number of slides shown at once, fractions allowed. The number a
	 * layout actually shows is computed by the CSS, so a pattern that needs it reads
	 * the computed style
	 */
	readonly slidesPerView: number;
	/** How many slides one previous / next move goes */
	readonly slidesPerMove: number;
	/** The accessible name of the whole carousel. Where to put it is up to the pattern */
	readonly accessibleName: string;
}

/**
 * The implementation of a carousel pattern. It sets up the one carousel it is given
 * (`element` is the `[data-bgi="carousel"]` element) synchronously and returns a
 * function that undoes it, an empty function when there is nothing to undo. It
 * never returns a `Promise`: the runtime calls the returned function synchronously
 * in `destroy()`. Finding carousels, choosing the pattern and skipping a carousel
 * that is set up already are the runtime's work, not the pattern's.
 *
 * The same shape as `CarouselPatternSetup` of `@burger-editor/core`, declared here
 * for the same reason as {@link CarouselProps}.
 * @example
 * ```ts
 * const setup: CarouselPatternSetup = ({ element, props }) => {
 * 	element.dataset.example = props.pattern;
 * 	return () => delete element.dataset.example;
 * };
 * ```
 */
export type CarouselPatternSetup = (context: {
	readonly element: HTMLElement;
	readonly props: CarouselProps;
}) => () => void;

/**
 * One entry of `carousel.patterns`: the same schema as
 * `itemOptions.carousel.patterns` of the BurgerEditor config. A string names a
 * built-in pattern. `module` is the implementation; the runtime runs only an
 * imported function and never imports a module specifier, so a string `module`, or
 * a built-in name without one, has no implementation here. `label`, `useProps` and
 * `override` are read by the editor and the build, not by the runtime: the runtime
 * runs a `module` given for a built-in name whether or not `override` is set.
 * @example
 * ```ts
 * import native from '@burger-editor/runtime/carousel/native';
 *
 * const patterns: CarouselPatternConfig[] = [{ name: 'native', label: 'ブラウザ標準', module: native }];
 * ```
 */
export type CarouselPatternConfig =
	| string
	| {
			readonly name: string;
			readonly label: string;
			readonly module?: string | CarouselPatternSetup;
			readonly useProps?: readonly (keyof CarouselProps)[];
			readonly override?: boolean;
	  };

/**
 * Configuration of {@link BurgerEditorRuntimeConfig.carousel}
 * @example
 * ```ts
 * import native from '@burger-editor/runtime/carousel/native';
 *
 * const carousel: CarouselRuntimeConfig = {
 * 	patterns: [{ name: 'native', label: 'ブラウザ標準', module: native }],
 * };
 * ```
 */
export interface CarouselRuntimeConfig {
	/**
	 * The patterns this runtime can run, in the order of the editor's choices. The
	 * first one is the pattern of a carousel that saved no `data-bge-pattern`.
	 * Omitted, the only pattern is `native` without an implementation. At least one
	 * entry is required, and a name may appear once.
	 *
	 * A carousel whose pattern is not listed, or has no implementation, is reported
	 * with `console.warn` and runs the listed `native` implementation instead; without
	 * one, it is left to the HTML and the CSS.
	 */
	readonly patterns?: readonly CarouselPatternConfig[];
}

/**
 * BurgerEditor Runtime Configuration
 * @example
 * ```ts
 * import native from '@burger-editor/runtime/carousel/native';
 *
 * const config: BurgerEditorRuntimeConfig = {
 * 	root: document.querySelector('main') ?? document,
 * 	carousel: { patterns: [{ name: 'native', label: 'ブラウザ標準', module: native }] },
 * 	imageModal: { closeButtonLabel: 'Close' },
 * };
 * ```
 */
export interface BurgerEditorRuntimeConfig {
	/**
	 * The range this runtime manages. It must be connected to its document, and it
	 * may not be, contain or be inside the range of another running runtime in the
	 * same tree. A `ShadowRoot` is a range of its own: a runtime on the document does
	 * not reach into it
	 * @default document
	 */
	readonly root?: Document | Element | ShadowRoot;

	/**
	 * The carousel patterns
	 */
	readonly carousel?: CarouselRuntimeConfig;

	/**
	 * The image modal. `false` turns it off
	 * @default true
	 */
	readonly imageModal?: boolean | ImageModalConfig;
}

/**
 * A running runtime, returned by `initBurgerEditorRuntime()` and listed by
 * `getRuntimes()`. It is identified by `root`; there is no key.
 * @example
 * ```ts
 * const runtime = initBurgerEditorRuntime({ root: container });
 * container.append(newContent);
 * runtime.init(newContent);
 * // Before replacing or moving `container`
 * runtime.destroy();
 * ```
 */
export interface BurgerEditorRuntime {
	/** The range this runtime manages */
	readonly root: Document | Element | ShadowRoot;

	/**
	 * Sets up what is in `element` (and `element` itself) that this runtime has not
	 * set up yet, skipping what it has. `element` must be in `root`. Changes to
	 * `root` that the watch of block structures has not handled yet are handled
	 * first. An element the watch removed, then or earlier, is skipped: nothing is
	 * set up in it. Block structures nested in the items of `element` are kept, as
	 * content the page saved
	 * @throws {Error} when `element` is outside `root`, another runtime manages it,
	 * or the runtime is destroyed
	 */
	init(element: Element): void;

	/**
	 * Undoes everything this runtime set up and stops watching `root`,
	 * synchronously, and releases `root` so another runtime may manage it. The block
	 * structures it removed are not put back. It works after `root` is detached.
	 * Calling it again does nothing
	 */
	destroy(): void;
}
