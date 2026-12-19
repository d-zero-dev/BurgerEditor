import type { BurgerEditorRuntime, BurgerEditorRuntimeConfig } from './types.js';

import { setupCarousels } from './carousel/index.js';
import { resolvePatterns } from './carousel/patterns.js';
import { setupImageModals } from './image-modal/index.js';
import { claim, managedByAnother, runtimesOf } from './registry.js';

/**
 * Sets up the BurgerEditor content in `root` and returns a handle that undoes it.
 *
 * Everything runs synchronously, in this order: the configuration is checked, `root`
 * must be connected, and `root` is claimed in the page's shared registry (another
 * runtime, in this bundle or another, may not manage the same range, an ancestor or
 * a descendant). Only then is anything set up: each carousel with its pattern, and
 * the image modals. If a setup throws or does not return a function, the setups that
 * ran before it are undone, `root` is released and the error is rethrown. What the
 * failing setup changed itself is not undone: it has no cleanup.
 *
 * `root` must stay where it is while the runtime runs. A runtime whose root is
 * detached without `destroy()` is not seen when another runtime claims a range, so
 * the handle's `init()` refuses an element that another runtime manages.
 *
 * The runtime imports no pattern by itself. Pass the implementations in
 * `carousel.patterns`; `@burger-editor/runtime/carousel/native` is the built-in
 * `native`. A page that loads before the DOM is ready calls this on
 * `DOMContentLoaded`.
 * @param config - the root, the carousel patterns and the image modal
 * @returns the handle of the running runtime
 * @throws {TypeError} for an invalid configuration (an empty `carousel.patterns`, a
 * name that appears twice, a root that is not a document, an element or a shadow root)
 * @throws {Error} when `root` is not connected, another runtime manages an
 * overlapping range, or a pattern setup throws or does not return a function
 * @example
 * ```ts
 * import { initBurgerEditorRuntime } from '@burger-editor/runtime';
 * import native from '@burger-editor/runtime/carousel/native';
 *
 * const runtime = initBurgerEditorRuntime({
 * 	carousel: { patterns: [{ name: 'native', label: 'ブラウザ標準', module: native }] },
 * 	imageModal: { closeButtonLabel: '閉じる' },
 * });
 *
 * // Content added later
 * runtime.init(addedElement);
 * // Before the content is replaced
 * runtime.destroy();
 * ```
 */
export function initBurgerEditorRuntime(
	config: BurgerEditorRuntimeConfig = {},
): BurgerEditorRuntime {
	const { root = document, carousel = {}, imageModal = true } = config;
	if (!isRoot(root)) {
		throw new TypeError(
			'[BurgerEditor] root must be a Document, an Element or a ShadowRoot',
		);
	}
	const patterns = resolvePatterns(carousel.patterns);
	const imageModalConfig =
		imageModal === false ? null : typeof imageModal === 'object' ? imageModal : {};
	if (!root.isConnected) {
		throw new Error('[BurgerEditor] The runtime root is not connected to a document');
	}

	const cleanups: (() => void)[] = [];
	const carousels = new WeakSet<Element>();
	const buttons = new WeakSet<Element>();
	let release: (() => void) | null = null;

	const setupIn = (scope: Document | Element | ShadowRoot) => {
		setupCarousels(scope, patterns, carousels, cleanups);
		if (imageModalConfig) {
			setupImageModals(scope, imageModalConfig, buttons, cleanups);
		}
	};

	const runtime: BurgerEditorRuntime = Object.freeze({
		root,
		init(element: Element) {
			if (!release) {
				throw new Error('[BurgerEditor] The runtime is destroyed');
			}
			if (!root.contains(element)) {
				throw new Error('[BurgerEditor] The element is outside the root of the runtime');
			}
			if (managedByAnother(element, runtime)) {
				throw new Error(
					'[BurgerEditor] Another runtime manages this element, an ancestor or a descendant of it',
				);
			}
			setupIn(element);
		},
		destroy() {
			if (!release) {
				return;
			}
			const releaseRoot = release;
			release = null;
			// Every cleanup runs even if one throws, and the root is released in any
			// case, so a broken pattern cannot keep the range owned
			let failure: { error: unknown } | null = null;
			for (const cleanup of cleanups.splice(0).toReversed()) {
				try {
					cleanup();
				} catch (error) {
					failure ??= { error };
				}
			}
			releaseRoot();
			if (failure) {
				throw failure.error;
			}
		},
	});

	release = claim(root, runtime);
	try {
		setupIn(root);
	} catch (error) {
		runtime.destroy();
		throw error;
	}
	return runtime;
}

/**
 * The runtimes running in this document, whichever bundle started them. Runtimes that manage
 * a shadow root of this document are included; runtimes in an iframe are not.
 *
 * It returns a new array each time; changing it changes nothing. It is `[]` until
 * a runtime starts, and there is no way to wait for one.
 * @returns the handles, each identified by its `root`
 * @throws {Error} when another copy of the runtime on the page uses an incompatible
 * registry protocol
 * @example
 * ```ts
 * import { getRuntimes } from '@burger-editor/runtime';
 *
 * const runtime = getRuntimes().find((r) => r.root === document);
 * runtime?.init(addedElement);
 * ```
 */
export function getRuntimes(): BurgerEditorRuntime[] {
	return runtimesOf(document);
}

/**
 * Checked by `nodeType` rather than with `instanceof`, which fails for a node of
 * another window (an iframe)
 * @param value - the `root` option
 */
function isRoot(value: unknown): value is Document | Element | ShadowRoot {
	if (typeof value !== 'object' || value === null || !('nodeType' in value)) {
		return false;
	}
	const { nodeType } = value;
	return (
		nodeType === Node.ELEMENT_NODE ||
		nodeType === Node.DOCUMENT_NODE ||
		(nodeType === Node.DOCUMENT_FRAGMENT_NODE && 'host' in value)
	);
}
