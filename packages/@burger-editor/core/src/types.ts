import type { BurgerBlock } from './block/block.js';
import type { ContainerProps } from './block/types.js';
import type { BurgerEditorEngine } from './engine/engine.js';
import type { HealthCheckFunction } from './health-monitor.js';
import type { ItemData, ItemSeed } from './item/types.js';
import type { Mergeable } from '@burger-editor/utils';

export interface BurgerEditorEngineOptions {
	/**
	 * The element the engine mounts into, or a CSS selector for it
	 * (`document.querySelector`, first match wins). To place two engines in
	 * the same document, pass each its own element rather than a selector —
	 * a shared selector resolves both to the same node.
	 */
	readonly root: string | HTMLElement;
	readonly config: Config;
	readonly viewAreaClassList?: readonly string[];
	readonly initialContents:
		| string
		| {
				readonly main: string;
				readonly draft?: string;
		  };
	readonly blocks?: Record<string, BlockDefinition>;
	readonly items: Record<string, ItemSeed>;
	readonly catalog: BlockCatalog;
	readonly generalCSS: string;
	readonly view?: BurgerEditorView;
	readonly storageKey?: {
		readonly blockClipboard?: string;
	};
	readonly defineCustomElement?: (context: {
		readonly className?: string;
		readonly experimental?: Config['experimental'];
	}) => void | Promise<void>;
	readonly onUpdated?: (main: string, draft?: string) => void | Promise<void>;
	readonly fileIO?: FileAPI;
	readonly healthCheck?: {
		readonly enabled?: boolean;
		readonly interval?: number;
		readonly retryCount?: number;
		readonly checkHealth?: HealthCheckFunction;
	};
}

export type EditableAreaType = 'main' | 'draft';

/**
 * The single injection point through which the engine obtains its UI.
 *
 * The engine never receives references to UI-owned DOM (iframes,
 * textareas, menus) and therefore cannot mutate their attributes — the
 * only element crossing the boundary is the {@link EditableAreaHost}'s
 * `containerElement`, whose contents the engine owns. All presentation
 * state (visibility, visual/source mode, sizing) is rendered by the UI
 * layer from `engine.uiState` and engine events instead of being driven
 * imperatively from the engine.
 * @example
 * ```ts
 * function createMyView(): BurgerEditorView {
 * 	const teardown = () => {
 * 		// Unmount everything created by createAreaHost.
 * 	};
 * 	return {
 * 		async createAreaHost({ engine, stylesheets, classList }) {
 * 			// Build the area UI (e.g. mount a React component) and resolve
 * 			// once the content container exists.
 * 			return { containerElement };
 * 		},
 * 		// destroy and [Symbol.dispose] point at the same function — a
 * 		// `this`-dependent implementation breaks if a caller pulls
 * 		// `destroy` off the object before calling it.
 * 		destroy: teardown,
 * 		[Symbol.dispose]: teardown,
 * 	};
 * }
 * const engine = await BurgerEditorEngine.new({ ...options, view: createMyView() });
 * ```
 */
export interface BurgerEditorView extends Disposable {
	/**
	 * Create the host UI for one editable area (`main` or `draft`) and
	 * resolve with the content container the engine will own.
	 * @param context - The area being created and the resources to render it
	 */
	createAreaHost(context: EditableAreaHostContext): Promise<EditableAreaHost>;

	/**
	 * Tear down everything created by `createAreaHost`.
	 * @deprecated Use a `using` declaration (`[Symbol.dispose]`) instead.
	 */
	destroy(): void;
}

export interface EditableAreaHostContext {
	readonly type: EditableAreaType;
	readonly engine: BurgerEditorEngine;
	/** The serialized content the area starts with */
	readonly initialContent: string;
	/** Resolved stylesheet blob URLs to load into the area's document */
	readonly stylesheets: readonly { readonly path: string; readonly id: string }[];
	readonly classList: readonly string[];
}

export interface EditableAreaHost {
	/**
	 * The element the edited blocks live in. This is the only UI-provided
	 * element the engine holds a reference to; the engine owns its
	 * contents from here on (the UI layer must not manage them).
	 */
	readonly containerElement: HTMLElement;

	/**
	 * Animate the block-insertion marker. Optional presentation hook —
	 * when absent the engine treats the insertion as instantly complete.
	 * @param markerEl - The marker element wrapping the inserted block
	 */
	readonly animateInsertion?: (markerEl: HTMLElement) => Promise<void>;
}

export interface BlockCatalog {
	readonly [category: string]: ReadonlyArray<CatalogItem>;
}
export interface CatalogItem {
	readonly label: string;
	readonly definition: BlockDefinition;
}

export interface Config {
	readonly classList: readonly string[];
	readonly stylesheets: readonly {
		readonly path: string;
		readonly layer?: string;
	}[];
	readonly sampleImagePath: string;
	readonly sampleFilePath: string;
	readonly googleMapsApiKey: string | null;
	/**
	 * Media queries that switch a `<picture>`'s `<source>` to its second and
	 * later images. core only carries the value; the items read it. The
	 * standard `image` and `carousel` items (`@burger-editor/blocks`) give the
	 * first entry to a second image whose media query is empty (an empty
	 * `media` matches every viewport, so the second image would replace the
	 * first one even on a wide screen), whoever saves it, and their editor lists
	 * every entry as a choice next to an "other" choice for typing a value by
	 * hand. They trim entries, drop blank ones and collapse duplicates; if
	 * nothing is left (or it is omitted), they use `['(max-width: 767px)']`.
	 * @example
	 * ```ts
	 * const config: Partial<Config> = {
	 * 	mediaQueries: ['(max-width: 599px)', '(max-width: 1023px)'],
	 * };
	 * ```
	 */
	readonly mediaQueries?: readonly string[];
	/**
	 * Options for the standard items, grouped by item name
	 * (`itemOptions.<itemName>`). Unlike {@link Config.experimental}, the shape
	 * here is settled. Only `carousel` is defined; the options of `button` and
	 * `wysiwyg` are still under `experimental.itemOptions`.
	 *
	 * A pattern's `module` is the server's: the local server leaves it out of the
	 * config it sends to the browser, so a `Config` the editor receives has
	 * patterns of `name`, `label` and `useProps` only.
	 * @example
	 * ```ts
	 * const config: Partial<Config> = {
	 * 	itemOptions: {
	 * 		carousel: {
	 * 			patterns: ['native', { name: 'cards', label: 'Cards', module: './cards.js' }],
	 * 		},
	 * 	},
	 * };
	 * ```
	 */
	readonly itemOptions?: {
		readonly carousel?: CarouselItemOptions;
	};
	/**
	 * Opt-in features whose API is not settled yet. Every option here is off
	 * when omitted, and leaving it off must keep the editor's behavior
	 * exactly as if the option did not exist. Shapes may change or be removed
	 * in any release; a mature option is promoted out of `experimental`.
	 *
	 * Options are grouped by the item they affect (`itemOptions.<itemName>`).
	 * The engine only carries them: `wysiwyg` is forwarded to the custom
	 * element through `defineCustomElement`, and `button` is read by the
	 * button item's editor via `useEngine().config`.
	 * @example
	 * ```ts
	 * const config: Partial<Config> = {
	 * 	experimental: {
	 * 		itemOptions: {
	 * 			wysiwyg: { enableTextOnlyMode: true },
	 * 		},
	 * 	},
	 * };
	 * ```
	 */
	readonly experimental?: {
		readonly itemOptions?: {
			readonly wysiwyg?: {
				readonly enableTextOnlyMode?: boolean;
			};
			readonly button?: {
				readonly kinds?: readonly Mergeable<SelectableValue>[];
				readonly beforeIcons?: readonly Mergeable<SelectableValue>[];
				readonly afterIcons?: readonly Mergeable<SelectableValue>[];
			};
		};
	};
}

/**
 * The settings of a carousel an editor changes per carousel. This is the
 * largest set of them across the built-in and custom patterns; a pattern
 * lists the ones it uses in `useProps`. Implementation parameters are not
 * included.
 * @example
 * ```ts
 * const props: CarouselProps = {
 * 	pattern: 'native',
 * 	autoplay: false,
 * 	loop: 'none',
 * 	slidesPerView: 2.3,
 * 	slidesPerMove: 1,
 * 	accessibleName: 'Latest news',
 * };
 * ```
 */
export interface CarouselProps {
	/** The name of the pattern applied to the carousel */
	pattern: string;
	autoplay: boolean;
	/**
	 * `none` stops at both ends, `infinite` joins the end and the start
	 * visually, `rewind` goes back from the end to the start without visual
	 * continuity. A pattern decides what it does with a value it does not
	 * support.
	 */
	loop: 'none' | 'infinite' | 'rewind';
	/** Slides shown at once. A fraction such as `2.3` is allowed */
	slidesPerView: number;
	/** Slides one previous / next operation moves */
	slidesPerMove: number;
	/** The accessible name of the whole carousel */
	accessibleName: string;
}

/**
 * The function that initializes one carousel element and returns its cleanup.
 * It is synchronous and never returns a `Promise`. `@burger-editor/runtime`
 * depends on no other package, so it declares a function of the same shape
 * instead of importing this type; the editor never imports an implementation.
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
	readonly props: Readonly<CarouselProps>;
}) => () => void;

/**
 * One entry of `itemOptions.carousel.patterns`. A string is the name of a
 * built-in pattern. `module` is a module specifier (the module default-exports
 * a {@link CarouselPatternSetup}) or the function itself. `useProps` lists the
 * properties the editor shows for the pattern and every save keeps; the others
 * are saved as the template defaults (a carousel saved with a pattern name the
 * config does not list keeps them all). Omitted, it is `[]` even for a
 * built-in name. `override` permits a `module` to take over a built-in name.
 * A specifier that starts with `./` or `../` is relative to the config file. A
 * function cannot be imported by a build that generates the page's imports
 * from the config, so it suits only code that passes the patterns to the
 * runtime itself.
 * @example
 * ```ts
 * const patterns: CarouselPatternConfig[] = [
 * 	'native',
 * 	{ name: 'cards', label: 'Cards', module: './cards.js', useProps: ['slidesPerView'] },
 * ];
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
 * `itemOptions.carousel`
 * @example
 * ```ts
 * const options: CarouselItemOptions = { patterns: ['native'] };
 * ```
 */
export interface CarouselItemOptions {
	/**
	 * The patterns the editor offers, in order. The first one is the default.
	 * Omitted, the built-in patterns that have an implementation are offered;
	 * given, it replaces them (it is not merged) and must have one entry or more.
	 */
	readonly patterns?: readonly CarouselPatternConfig[];
}

export interface FileAPI {
	readonly getFileList?: (
		fileType: FileType,
		options: FileRequestOptions,
	) => Promise<FileListResult>;
	readonly postFile?: (
		fileType: FileType,
		file: File,
		progress: (uploaded: number, total: number) => Promise<void> | void,
	) => Promise<{
		readonly error: boolean;
		readonly uploaded: FileListItem;
		readonly result: FileListResult;
	}>;
	readonly deleteFile?: (
		fileType: FileType,
		url: string,
	) => Promise<{
		readonly error: boolean;
	}>;
}

export interface FileRequestOptions {
	readonly filter?: string;
	readonly page?: number;
	readonly selected?: string;
}

export type FileType = 'image' | 'pdf' | 'video' | 'audio' | 'other';

export interface FileListResult {
	readonly error: boolean;
	readonly data: readonly FileListItem[];
	readonly pagination: FileListPagination;
}

export interface FileListPagination {
	readonly current: number;
	readonly total: number;
}

export interface FileListItem {
	readonly fileId: string;
	readonly name: string;
	readonly url: string;
	readonly size: number;
	readonly timestamp: number;
	readonly sizes: {
		readonly original?: string | null;
		readonly small?: string | null;
	};
}

export interface BlockData {
	readonly name: string;
	readonly containerProps: Partial<ContainerProps>;
	readonly classList?: readonly string[];
	readonly style?: Record<string, string>;
	readonly id?: string | null;
	readonly items: BlockItemStructure;
}

export interface BlockDefinition extends Omit<BlockData, 'id'> {
	readonly img?: string;
	readonly svg?: string;
}

export type BlockItemStructure = ReadonlyArray<ReadonlyArray<BlockItem>>;

export type BlockItem =
	| string // "xxx" - アイテム名のみ
	| {
			readonly name: string;
			readonly data?: ItemData;
	  }; // { name: "xxx", data?: ... } - アイテム名と初期データ

/**
 * 選択可能な値のベース型
 */
export interface SelectableValue extends Record<string, unknown> {
	readonly value: string;
	readonly label: string;
}

export interface BurgerEditorEventMap {
	'bge:saved': { main: string; draft?: string };
	'bge:switch-content': { content: 'main' | 'draft' };
	'bge:block-change': { readonly block: BurgerBlock };
	'bge:server-online': { timestamp: number };
	'bge:server-offline': { timestamp: number };
	/**
	 * A React error boundary (or `createRoot`'s `onUncaughtError` /
	 * `onCaughtError`) caught an error rendering the client UI. This is a
	 * diagnostics signal only — `core` never reads it, it exists for
	 * platform layers (e.g. `local`) to log or surface the failure.
	 */
	'bge:error': { readonly error: unknown; readonly componentStack?: string };
}

declare global {
	interface ElementEventMap {
		'bge:saved': CustomEvent<BurgerEditorEventMap['bge:saved']>;
		'bge:switch-content': CustomEvent<BurgerEditorEventMap['bge:switch-content']>;
		'bge:block-change': CustomEvent<BurgerEditorEventMap['bge:block-change']>;
		'bge:server-online': CustomEvent<BurgerEditorEventMap['bge:server-online']>;
		'bge:server-offline': CustomEvent<BurgerEditorEventMap['bge:server-offline']>;
		'bge:error': CustomEvent<BurgerEditorEventMap['bge:error']>;
	}
}
