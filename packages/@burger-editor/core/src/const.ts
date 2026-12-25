export const CSS_LAYER = {
	base: 'bge-component-bases',
	components: 'bge-components',
	ui: 'bge-ui',
} as const;

export const BLOCK_OPTION_CSS_CUSTOM_PROPERTY_PREFIX = '--bge-options-';

export const BLOCK_OPTION_SCOPE_SELECTOR = `[data-bge-container]`;

/**
 * Style option category that picks the wrap width of an auto-fit / auto-fill
 * grid (`--bge-options-_grid_repeat-min-inline-size--{preset}`). It is an
 * ordinary style option; it has a name here because the block options dialog
 * places its select with the grid layout settings instead of the style list,
 * and because a saved `data-bge-container` word `--{preset}` reads back as it.
 * @example
 * ```ts
 * block.exportOptions().style?.[GRID_REPEAT_MIN_INLINE_SIZE_CATEGORY]; // 'large'
 * ```
 */
export const GRID_REPEAT_MIN_INLINE_SIZE_CATEGORY = '_grid_repeat-min-inline-size';

/**
 * Stand-in for an empty custom property value (`--x: ;`).
 *
 * Browsers keep such a declaration with the value `' '`, and project CSS
 * relies on it to hide a built-in style option, but jsdom drops it while
 * parsing, so a lower-priority declaration of the same property would win
 * instead. Code that loads CSS into jsdom (file-io's
 * `createStylesheetDocument()`) writes this value in its place, and
 * `getCustomProperties` treats it the same as an empty value.
 * @example
 * ```ts
 * const css = '[data-bge-container] { --bge-options-margin--none: ; }'.replace(
 * 	': ;',
 * 	`: ${EMPTY_CUSTOM_PROPERTY_VALUE};`,
 * );
 * ```
 */
export const EMPTY_CUSTOM_PROPERTY_VALUE = '--bge-empty-custom-property-value';
