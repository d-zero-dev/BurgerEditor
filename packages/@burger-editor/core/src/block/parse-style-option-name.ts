import type { ContainerType } from './types.js';

import { BLOCK_OPTION_CSS_CUSTOM_PROPERTY_PREFIX } from '../const.js';

/**
 * Split a style option custom property name into its category and key.
 *
 * `--bge-options-{category}` (the selected-value declaration) yields
 * `key: null`; `--bge-options-{category}--{key}` (a choice) yields both.
 * Option detection and the read-back of saved HTML both split through this
 * function, so a name is offered as a choice exactly when it can be read
 * back. Names that cannot be split unambiguously return `null`: an empty
 * category or key, or more than one `--` after the prefix. Characters are
 * otherwise not restricted.
 * @param property - Custom property name, including the leading `--`
 * @returns The category and key, or `null` when `property` is not a style
 * option name
 */
export function parseStyleOptionName(
	property: string,
): { readonly category: string; readonly key: string | null } | null {
	if (!property.startsWith(BLOCK_OPTION_CSS_CUSTOM_PROPERTY_PREFIX)) {
		return null;
	}
	const segments = property
		.slice(BLOCK_OPTION_CSS_CUSTOM_PROPERTY_PREFIX.length)
		.split('--');
	const [category, key] = segments;
	if (!category || segments.length > 2 || key === '') {
		return null;
	}
	return { category, key: key ?? null };
}

/**
 * The property name a value refers to, when the whole value is one `var()`
 * reference without a fallback. Whitespace and line breaks inside the
 * parentheses are allowed, as CSS formatters wrap long references.
 * @param value - Custom property value
 * @returns The referenced property name, or `null`
 */
export function parseVarReference(value: string): string | null {
	return /^var\(\s*([^\s(),]+)\s*\)$/.exec(value.trim())?.[1] ?? null;
}

/**
 * The container type a category is limited to, from its `_{type}_` prefix.
 * @param category - Style option category
 * @returns The container type, or `null` when the name has no type prefix
 */
export function containerTypeOfCategory(category: string): ContainerType | null {
	const type = /^_(grid|inline|float)_/.exec(category)?.[1];
	return (type as ContainerType | undefined) ?? null;
}
