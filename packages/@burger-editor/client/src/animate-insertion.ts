const INSERTION_ANIMATION_DURATION_MS = 400;

/**
 * Expand the block-insertion marker from zero to its natural height.
 *
 * Animates straight to `height: auto`. The target height is not measured
 * beforehand, because reading it would force a layout before the animation
 * starts. Browsers interpolate between a length and `auto` only while the
 * marker's computed `interpolate-size` is `allow-keywords`, so the document
 * that holds the marker must declare it (`EditableAreaView` injects the rule
 * into its iframe). Without it the marker stays at zero and then jumps to its
 * full height partway through, but the returned promise still settles.
 *
 * Implemented with `Element.animate()` because its `finished` promise
 * settles regardless of the animation's duration — a CSS transition +
 * `transitionend` never fires when the duration is 0 (e.g. under
 * `prefers-reduced-motion: reduce`), which would leave the engine's
 * processing flag stuck. Cancellation is also treated as completion.
 * @param markerEl - The marker element wrapping the inserted block
 * @example
 * ```ts
 * await animateInsertion(markerEl);
 * // The marker is fully expanded (or the animation was skipped).
 * ```
 */
export async function animateInsertion(markerEl: HTMLElement): Promise<void> {
	markerEl.style.overflow = 'hidden';

	const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
	const animation = markerEl.animate([{ height: '0px' }, { height: 'auto' }], {
		duration: reducedMotion ? 0 : INSERTION_ANIMATION_DURATION_MS,
		easing: 'ease',
	});
	await animation.finished.then(
		() => {},
		() => {},
	);
}
