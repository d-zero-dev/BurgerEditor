/**
 * The carousel patterns of one runtime: which implementation runs a carousel.
 *
 * There is no static registry of built-in patterns and no import of a module
 * specifier: a runtime runs only the functions its configuration hands over, so a
 * page bundles only the patterns it uses. A name without a function is still a
 * registered name (the editor offers it), but it has no implementation here.
 */
import type {
	CarouselPatternConfig,
	CarouselPatternSetup,
	CarouselProps,
} from '../types.js';

/**
 * The patterns of a runtime, resolved once from its configuration
 */
export interface CarouselPatterns {
	/** The pattern of a carousel that saved no `data-bge-pattern` */
	readonly defaultName: string;
	/** Registered names, each with its function or `null` without one */
	readonly setups: ReadonlyMap<string, CarouselPatternSetup | null>;
}

/**
 * Checks `carousel.patterns` and turns it into a lookup. Called before the runtime
 * takes ownership of its root, so a bad configuration changes nothing.
 * @param patterns - `carousel.patterns`; omitted, only `native` without an implementation
 * @throws {TypeError} for an empty list, an entry without a name, a `module` that is
 * neither a string nor a function, or a name that appears twice
 */
export function resolvePatterns(
	patterns: readonly CarouselPatternConfig[] | undefined,
): CarouselPatterns {
	const list: readonly unknown[] = patterns ?? ['native'];
	if (!Array.isArray(list)) {
		throw new TypeError('[BurgerEditor] carousel.patterns must be an array');
	}
	if (list.length === 0) {
		throw new TypeError('[BurgerEditor] carousel.patterns needs at least one pattern');
	}
	const setups = new Map<string, CarouselPatternSetup | null>();
	for (const [index, entry] of list.entries()) {
		const { name, setup } = readEntry(entry, index);
		if (setups.has(name)) {
			throw new TypeError(
				`[BurgerEditor] carousel.patterns has the name "${name}" more than once`,
			);
		}
		setups.set(name, setup);
	}
	const [defaultName] = setups.keys();
	if (defaultName === undefined) {
		throw new TypeError('[BurgerEditor] carousel.patterns needs at least one pattern');
	}
	return { defaultName, setups };
}

/**
 * @param entry - one entry of `carousel.patterns`, not yet checked
 * @param index - its position, for the error message
 */
function readEntry(
	entry: unknown,
	index: number,
): { name: string; setup: CarouselPatternSetup | null } {
	const at = `[BurgerEditor] carousel.patterns[${index}]`;
	if (typeof entry === 'string') {
		if (entry === '') {
			throw new TypeError(`${at} is an empty name`);
		}
		return { name: entry, setup: null };
	}
	if (typeof entry !== 'object' || entry === null) {
		throw new TypeError(`${at} must be a name or an object`);
	}
	const name: unknown = Reflect.get(entry, 'name');
	if (typeof name !== 'string' || name === '') {
		throw new TypeError(`${at}.name must be a non-empty string`);
	}
	const module: unknown = Reflect.get(entry, 'module');
	if (isSetup(module)) {
		return { name, setup: module };
	}
	if (module === undefined || typeof module === 'string') {
		return { name, setup: null };
	}
	throw new TypeError(`${at}.module must be a module specifier or a function`);
}

/**
 * A function is taken as a pattern setup; whether it keeps the contract (a cleanup
 * function, synchronously) is checked when it runs
 * @param value - a `module` value
 */
function isSetup(value: unknown): value is CarouselPatternSetup {
	return typeof value === 'function';
}

/**
 * Chooses the implementation for one carousel. A name that is not registered, or
 * has no implementation, is reported on every page (development or production)
 * and runs the registered `native` instead, so the content stays reachable; without
 * a `native` implementation, nothing runs and the HTML and CSS show the carousel.
 * The saved name is kept in `props.pattern`.
 * @param patterns - the patterns of the runtime
 * @param props - the props read from the carousel
 * @param element - the carousel, shown with the warning
 */
export function setupOf(
	patterns: CarouselPatterns,
	props: CarouselProps,
	element: HTMLElement,
): CarouselPatternSetup | null {
	const setup = patterns.setups.get(props.pattern);
	if (setup) {
		return setup;
	}
	const reason =
		setup === undefined
			? `"${props.pattern}" is not a registered pattern`
			: `"${props.pattern}" has no implementation`;
	const fallback = patterns.setups.get('native') ?? null;
	// eslint-disable-next-line no-console
	console.warn(
		`[BurgerEditor] Carousel pattern ${reason}; ${
			fallback ? 'running "native" instead' : 'leaving it to the HTML and CSS'
		}.`,
		element,
	);
	return fallback;
}
