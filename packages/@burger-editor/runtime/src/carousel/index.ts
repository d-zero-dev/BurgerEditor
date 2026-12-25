/**
 * Sets up the carousel items in a range with their patterns.
 *
 * The runtime owns finding carousels, choosing each one's pattern and skipping one
 * that is set up already; a pattern only sets up the one element it is given. The
 * look and the default behavior (scroll snap, `::scroll-button()`,
 * `::scroll-marker`) are the blocks CSS's, so a carousel without a running pattern
 * still scrolls.
 */
import type { CarouselPatterns } from './patterns.js';

import { elementsIn, isHTMLElement } from '../scope.js';

import { setupOf } from './patterns.js';
import { readCarouselProps } from './props.js';

const SELECTOR = '[data-bgi="carousel"]';

/**
 * Runs the pattern of each carousel in `scope` that is not in `done`.
 * A cleanup is added to `cleanups` as soon as its setup returns, so the caller can
 * undo what ran before a failing setup. A carousel whose setup throws or does not
 * return a function is not marked as done, so a later `init()` runs it again; what
 * that setup changed itself is not undone, since there is no cleanup to call.
 * @param scope - the range to look in, the element itself included
 * @param patterns - the patterns of the runtime
 * @param done - the carousels set up already; updated
 * @param cleanups - the cleanups of the runtime; appended to
 * @throws {TypeError} when a setup does not return a function
 */
export function setupCarousels(
	scope: Document | Element | ShadowRoot,
	patterns: CarouselPatterns,
	done: WeakSet<Element>,
	cleanups: (() => void)[],
): void {
	for (const element of elementsIn(scope, SELECTOR)) {
		if (!isHTMLElement(element) || done.has(element)) {
			continue;
		}
		done.add(element);
		const props = readCarouselProps(element, patterns.defaultName);
		const setup = setupOf(patterns, props, element);
		if (!setup) {
			continue;
		}
		let cleanup: unknown;
		try {
			cleanup = setup({ element, props });
		} catch (error) {
			done.delete(element);
			throw error;
		}
		if (typeof cleanup !== 'function') {
			done.delete(element);
			throw new TypeError(
				`[BurgerEditor] The setup of the carousel pattern "${props.pattern}" must return a function synchronously`,
			);
		}
		cleanups.push(() => {
			done.delete(element);
			cleanup();
		});
	}
}
