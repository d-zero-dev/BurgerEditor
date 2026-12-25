/**
 * Reading `CarouselProps` from a saved carousel.
 *
 * The settings live on the carousel's wrapper (the parent of its slide list, the
 * root of the item's template): `data-bge-*` attributes, and the slides per view as
 * `--per-view` in its `style` only (the value is kept in one place). The wrapper
 * is the parent of the first `[data-bge-list]` in document order: the images of
 * each slide are a nested `[data-bge-list]` that comes after it. In the saved HTML
 * it is the element the blocks CSS selects as `[data-bgi='carousel'] > :has(> [data-bge-list])`.
 *
 * Saved HTML can be edited by hand (and carousels saved by an older template
 * have a boolean `data-bge-loop`, where `"true"` reads as `'none'`), so any value
 * outside its type becomes the default instead of reaching a pattern.
 */
import type { CarouselProps } from '../types.js';

const LOOPS: readonly CarouselProps['loop'][] = ['none', 'infinite', 'rewind'];

/**
 * @param element - the `[data-bgi="carousel"]` element
 * @param defaultPattern - the pattern of a carousel without `data-bge-pattern`, or with an empty one
 */
export function readCarouselProps(
	element: HTMLElement,
	defaultPattern: string,
): CarouselProps {
	const wrapper =
		element.querySelector<HTMLElement>('[data-bge-list]')?.parentElement ?? element;
	const attr = (name: string) => wrapper.getAttribute(`data-bge-${name}`);
	const loop = attr('loop');
	return Object.freeze({
		pattern: attr('pattern') || defaultPattern,
		autoplay: attr('autoplay') === 'true',
		loop: LOOPS.find((value) => value === loop) ?? 'none',
		slidesPerView: atLeastOne(wrapper.style.getPropertyValue('--per-view'), false),
		slidesPerMove: atLeastOne(attr('slides-per-move'), true),
		accessibleName: attr('accessible-name') ?? '',
	});
}

/**
 * @param value - the saved text
 * @param integer - whether a fraction is out of the type
 * @returns the number when it is finite and at least 1 (an integer if `integer`), otherwise 1
 */
function atLeastOne(value: string | null, integer: boolean): number {
	const number = value === null || value.trim() === '' ? Number.NaN : Number(value);
	const valid =
		Number.isFinite(number) && number >= 1 && (!integer || Number.isInteger(number));
	return valid ? number : 1;
}
