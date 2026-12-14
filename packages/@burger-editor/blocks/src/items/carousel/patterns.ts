import type { CarouselPatternConfig, CarouselProps, Config } from '@burger-editor/core';

/**
 * A pattern as the editor sees it: JSON only. The implementation (`module`) and
 * `override` are build / runtime concerns and are not carried here.
 * @example
 * ```ts
 * const pattern: ResolvedCarouselPattern = {
 * 	name: 'native',
 * 	label: 'ブラウザ標準',
 * 	useProps: ['slidesPerView'],
 * };
 * ```
 */
export interface ResolvedCarouselPattern {
	readonly name: string;
	readonly label: string;
	/** Never contains `pattern`: the pattern select is always shown and always saved */
	readonly useProps: readonly Exclude<keyof CarouselProps, 'pattern'>[];
}

/**
 * The result of {@link resolveCarouselPatterns}.
 * @example
 * ```ts
 * const { patterns, defaultPattern } = resolveCarouselPatterns();
 * ```
 */
export interface ResolvedCarouselPatterns {
	readonly patterns: readonly ResolvedCarouselPattern[];
	/** The name of the first pattern */
	readonly defaultPattern: string;
}

/**
 * Thrown for an `itemOptions.carousel.patterns` that cannot be used.
 * @example
 * ```ts
 * try {
 * 	resolveCarouselPatterns([]);
 * } catch (error) {
 * 	error instanceof CarouselPatternConfigError; // true
 * }
 * ```
 */
export class CarouselPatternConfigError extends Error {
	override readonly name = 'CarouselPatternConfigError';
}

/**
 * The built-in patterns that have an implementation, in the order the editor
 * offers them. The label and the default `useProps` of each are owned here;
 * the implementation of the setup is owned by `@burger-editor/runtime`.
 *
 * `native` does nothing in JavaScript, so only the property the CSS reads
 * (`slidesPerView`, as `--per-view`) is editable. It has no `accessibleName`
 * because it does not apply one.
 *
 * A pattern without an implementation is not listed: the editor would let a
 * user pick a pattern that does nothing.
 * @example
 * ```ts
 * import { BUILT_IN_CAROUSEL_PATTERNS } from '@burger-editor/blocks';
 *
 * const names = BUILT_IN_CAROUSEL_PATTERNS.map((pattern) => pattern.name); // ['native']
 * ```
 */
export const BUILT_IN_CAROUSEL_PATTERNS: readonly ResolvedCarouselPattern[] = [
	{ name: 'native', label: 'ブラウザ標準', useProps: ['slidesPerView'] },
];

/**
 * Built-in names that exist but have no implementation, so they cannot be used.
 * Told apart from an unknown name so that the message does not say a built-in
 * pattern is not a built-in pattern.
 */
const UNIMPLEMENTED_BUILT_IN_NAMES: ReadonlySet<string> = new Set([
	'arrows',
	'tabs',
	'scroll',
]);

type EditableProp = Exclude<keyof CarouselProps, 'pattern'>;

// Keyed by the type, so a property added to `CarouselProps` fails to compile here
// until it is decided whether an editor may edit it
const EDITABLE_PROP_KEYS = {
	autoplay: true,
	loop: true,
	slidesPerView: true,
	slidesPerMove: true,
	accessibleName: true,
} as const satisfies Record<EditableProp, true>;

const EDITABLE_PROPS: ReadonlySet<string> = new Set(Object.keys(EDITABLE_PROP_KEYS));

/**
 * The properties `useProps` can list, in the order the editor shows them
 */
export const CAROUSEL_EDITABLE_PROPS = Object.keys(
	EDITABLE_PROP_KEYS,
) as readonly EditableProp[];

/**
 * Resolve `itemOptions.carousel.patterns` into the serializable list the
 * editor, `normalizeItemData` and the local server's `/config.json` share.
 *
 * Omitted, the built-in patterns are returned. Given, the array replaces them
 * (no merge) and the first entry is the default. It must have one entry or
 * more. A string is a built-in name and takes the built-in label and `useProps`;
 * an object takes its own, and `useProps` omitted is `[]` even when the name is a
 * built-in one (an override does not inherit them). `pattern` in `useProps` is
 * dropped.
 *
 * It has no DOM and no Node dependency, so every consumer of the config reaches
 * the same result. It is idempotent: resolving its own output gives the same
 * output. The result is a copy, so changing it does not change the built-in
 * patterns or a later result.
 *
 * `module` and `override` are checked for their type only. Whether a custom name
 * has a `module` is checked by `resolveConfig()` of `@burger-editor/file-io`, and
 * whether a `module` may take over a built-in name (`override: true`) is checked
 * where the module is resolved: this function never reads the implementation, and
 * the list it returns (what `/config.json` sends) has no `module`.
 * @param patterns - `itemOptions.carousel.patterns` as written
 * @returns the patterns in order and the default pattern name
 * @throws {CarouselPatternConfigError} when `patterns` is not an array or is empty, or an entry is neither a usable built-in name nor an object with a non-empty `name` and `label`, has a `module` that is neither a non-empty string nor a function, has an `override` that is not a boolean, names a property `CarouselProps` does not have, or repeats a name
 * @example
 * ```ts
 * const { patterns, defaultPattern } = resolveCarouselPatterns([
 * 	{ name: 'cards', label: 'Cards', module: './cards.js', useProps: ['slidesPerView'] },
 * 	'native',
 * ]);
 * // defaultPattern === 'cards'
 * ```
 */
export function resolveCarouselPatterns(
	patterns?: readonly CarouselPatternConfig[],
): ResolvedCarouselPatterns {
	if (patterns === undefined) {
		return fromList(BUILT_IN_CAROUSEL_PATTERNS.map((pattern) => copy(pattern)));
	}
	if (!Array.isArray(patterns)) {
		throw new CarouselPatternConfigError(
			'itemOptions.carousel.patterns must be an array',
		);
	}
	return fromList(patterns.map((entry, index) => resolveEntry(entry, index)));
}

/**
 * The patterns of `config` for the editor and `normalizeItemData`, which must not
 * throw: an `itemOptions.carousel.patterns` that cannot be used gives the built-in
 * patterns instead. `resolveConfig()` of `@burger-editor/file-io` rejects such a
 * config at startup; a CMS that passes the config to the client directly does not
 * go through it, and a saved page must still be editable there.
 * @param config - the editor config
 * @returns the patterns and the default pattern name. `fallback` is `true` when
 * they are the built-in patterns in place of a config that cannot be used, so
 * that saving does not reset values by `useProps` the author never configured
 */
export function carouselPatternsOf(
	config: Pick<Config, 'itemOptions'> | undefined,
): ResolvedCarouselPatterns & { readonly fallback: boolean } {
	try {
		return {
			...resolveCarouselPatterns(config?.itemOptions?.carousel?.patterns),
			fallback: false,
		};
	} catch (error) {
		if (error instanceof CarouselPatternConfigError) {
			return { ...resolveCarouselPatterns(), fallback: true };
		}
		throw error;
	}
}

/**
 * @param pattern - A resolved pattern
 * @returns A copy that shares nothing with `pattern`
 */
function copy(pattern: ResolvedCarouselPattern): ResolvedCarouselPattern {
	return { name: pattern.name, label: pattern.label, useProps: [...pattern.useProps] };
}

/**
 * Reject an empty list and a repeated name, and pair the list with its default.
 * @param list - The resolved patterns, in order
 */
function fromList(list: readonly ResolvedCarouselPattern[]): ResolvedCarouselPatterns {
	const [first] = list;
	if (!first) {
		throw new CarouselPatternConfigError(
			'itemOptions.carousel.patterns must have at least one pattern; omit it to use the built-in patterns',
		);
	}
	const seen = new Set<string>();
	for (const { name } of list) {
		if (seen.has(name)) {
			throw new CarouselPatternConfigError(
				`itemOptions.carousel.patterns has the name "${name}" more than once`,
			);
		}
		seen.add(name);
	}
	return { patterns: list, defaultPattern: first.name };
}

/**
 * @param value - Any value
 * @returns Whether `value` is a plain object (not `null`, not an array)
 */
function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * @param value - Any value
 * @returns Whether `value` is a property an editor may edit
 */
function isEditableProp(value: unknown): value is EditableProp {
	return typeof value === 'string' && EDITABLE_PROPS.has(value);
}

/**
 * Resolve one entry: a built-in name, or an object with its own label.
 * @param entry - The entry as written
 * @param index - Its position, for the error message
 */
function resolveEntry(entry: unknown, index: number): ResolvedCarouselPattern {
	const where = `itemOptions.carousel.patterns[${index}]`;
	if (typeof entry === 'string') {
		const builtIn = BUILT_IN_CAROUSEL_PATTERNS.find((p) => p.name === entry);
		if (builtIn) {
			return copy(builtIn);
		}
		throw new CarouselPatternConfigError(
			UNIMPLEMENTED_BUILT_IN_NAMES.has(entry)
				? `${where}: "${entry}" is a built-in pattern name without an implementation, so it cannot be used`
				: `${where}: "${entry}" is not a built-in pattern. Use an object with name, label and module for a custom pattern`,
		);
	}
	if (!isRecord(entry)) {
		throw new CarouselPatternConfigError(
			`${where} must be a built-in pattern name or an object`,
		);
	}
	const { name, label, useProps, module, override } = entry;
	if (typeof name !== 'string' || name === '') {
		throw new CarouselPatternConfigError(`${where}.name must be a non-empty string`);
	}
	if (typeof label !== 'string' || label === '') {
		throw new CarouselPatternConfigError(`${where}.label must be a non-empty string`);
	}
	if (
		module !== undefined &&
		typeof module !== 'function' &&
		(typeof module !== 'string' || module === '')
	) {
		throw new CarouselPatternConfigError(
			`${where}.module must be a non-empty module specifier or a function`,
		);
	}
	if (override !== undefined && typeof override !== 'boolean') {
		throw new CarouselPatternConfigError(`${where}.override must be a boolean`);
	}
	return { name, label, useProps: resolveUseProps(useProps, where) };
}

/**
 * Validate `useProps`, drop `pattern` and repeated names.
 * @param useProps - The value as written; `undefined` is `[]`
 * @param where - The setting's path, for the error message
 */
function resolveUseProps(useProps: unknown, where: string): EditableProp[] {
	if (useProps === undefined) {
		return [];
	}
	if (!Array.isArray(useProps)) {
		throw new CarouselPatternConfigError(`${where}.useProps must be an array`);
	}
	const props: unknown[] = useProps;
	const result: EditableProp[] = [];
	for (const prop of props) {
		if (prop === 'pattern') {
			continue;
		}
		if (!isEditableProp(prop)) {
			throw new CarouselPatternConfigError(
				`${where}.useProps has "${String(prop)}", which CarouselProps does not have`,
			);
		}
		if (!result.includes(prop)) {
			result.push(prop);
		}
	}
	return result;
}
