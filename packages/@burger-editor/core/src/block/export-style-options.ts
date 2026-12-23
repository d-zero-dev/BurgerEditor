import {
	BLOCK_OPTION_CSS_CUSTOM_PROPERTY_PREFIX,
	GRID_REPEAT_MIN_INLINE_SIZE_CATEGORY,
} from '../const.js';

import { parseStyleOptionName, parseVarReference } from './parse-style-option-name.js';

/**
 * Read the selected style options back from a block container's inline
 * `style`, plus the grid wrap width saved as a `data-bge-container` word.
 *
 * Each `--bge-options-{category}: var(--bge-options-{category}--{key})`
 * declaration becomes `{ [category]: key }`, which is the inverse of
 * `importStyleOptions`. Names are split the same way the editor's option
 * detection splits them, so any category and key the editor offers as a
 * choice round-trips, whatever characters they use. Names containing `--`
 * (or a category ending in `-`) cannot be split unambiguously and are
 * ignored, as are declarations whose `var()` points at another category or
 * that are not a single `var()` reference.
 *
 * A grid container whose `data-bge-container` holds a `--{preset}` word shows
 * that preset where a CSS rule maps the word on the frame (`general.css` maps
 * `small`, `medium` and `large`; other names need the project's own rule),
 * which wins over the container's inline `style`. So the word is returned as
 * `_grid_repeat-min-inline-size` and takes precedence over the `style`
 * declaration. `importOptions` writes it back as a `style` declaration.
 * @param el - Block container element whose inline `style` holds the options
 * @returns Map of category to selected key
 * @example
 * ```ts
 * el.setAttribute('style', '--bge-options-gap: var(--bge-options-gap--2x)');
 * exportStyleOptions(el); // { gap: '2x' }
 *
 * el.dataset.bgeContainer = 'grid:auto-fit:--large';
 * exportStyleOptions(el); // { gap: '2x', '_grid_repeat-min-inline-size': 'large' }
 * ```
 */
export function exportStyleOptions(el: HTMLElement): Record<string, string> {
	const style: Record<string, string> = {};
	// jsdom's CSSStyleDeclaration is not always iterable; use indexed access
	// so the same loop works in browser, jsdom, and any DOM that exposes the
	// standard `length` + `item()` interface.
	const decl = el.style;
	for (let i = 0; i < decl.length; i++) {
		const property = decl.item(i);
		const declared = parseStyleOptionName(property);
		if (!declared || declared.key !== null) {
			continue;
		}
		const reference = parseVarReference(decl.getPropertyValue(property));
		const referenced = reference ? parseStyleOptionName(reference) : null;
		if (referenced?.key == null || referenced.category !== declared.category) {
			continue;
		}

		style[declared.category] = referenced.key;
	}

	const wrapWidth = wrapWidthWord(el.dataset.bgeContainer);
	if (wrapWidth) {
		style[GRID_REPEAT_MIN_INLINE_SIZE_CATEGORY] = wrapWidth;
	}

	return style;
}

/**
 * The preset name of the `--{preset}` word of a grid's `data-bge-container`,
 * with its case kept: it is used in a custom property name, which is
 * case-sensitive.
 * @param container - `data-bge-container` value
 */
function wrapWidthWord(container: string | undefined): string | null {
	const [type, ...words] = container?.split(':').map((word) => word.trim()) ?? [];
	if (type?.toLowerCase() !== 'grid') {
		return null;
	}
	return (
		words
			.filter((word) => word.startsWith('--'))
			.map((word) => word.slice(2))
			.find(isPresetName) ?? null
	);
}

/**
 * Whether a name reads back after `importOptions` writes it as a `var()`
 * reference to the preset
 * @param name - Preset name
 */
function isPresetName(name: string) {
	const property = `${BLOCK_OPTION_CSS_CUSTOM_PROPERTY_PREFIX}${GRID_REPEAT_MIN_INLINE_SIZE_CATEGORY}--${name}`;
	return (
		parseVarReference(`var(${property})`) !== null &&
		parseStyleOptionName(property)?.key === name
	);
}
