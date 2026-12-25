import type {
	BurgerEditorRuntime,
	CarouselPatternSetup,
	CarouselProps,
} from './types.js';
import type { Config } from '@burger-editor/core';

import { items } from '@burger-editor/blocks';
import { Item } from '@burger-editor/core';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import * as bundled from '../dist/runtime.js';

import native from './carousel/native.js';

import { getRuntimes, initBurgerEditorRuntime } from './index.js';

/**
 * The key other bundles of the runtime use for the shared registry. It is a protocol
 * between bundles, so the test spells it out instead of importing it
 */
const REGISTRY_KEY = Symbol.for('@burger-editor/runtime/registry');

interface Attributes {
	readonly pattern?: string;
	readonly autoplay?: string;
	readonly loop?: string;
	readonly perView?: string;
	readonly slidesPerMove?: string;
	readonly accessibleName?: string;
}

/**
 * A carousel item in the shape of the saved HTML: the `[data-bgi="carousel"]`
 * element, the wrapper that carries the settings, and the slide list
 * @param attributes - the settings to write; a missing one is not written
 */
function carousel(attributes: Attributes = {}): HTMLElement {
	const item = document.createElement('div');
	item.dataset.bgi = 'carousel';
	const wrapper = document.createElement('div');
	const names = {
		pattern: 'data-bge-pattern',
		autoplay: 'data-bge-autoplay',
		loop: 'data-bge-loop',
		slidesPerMove: 'data-bge-slides-per-move',
		accessibleName: 'data-bge-accessible-name',
	} as const;
	for (const [key, name] of Object.entries(names)) {
		const value = attributes[key as keyof typeof names];
		if (value !== undefined) {
			wrapper.setAttribute(name, value);
		}
	}
	if (attributes.perView !== undefined) {
		wrapper.style.setProperty('--per-view', attributes.perView);
	}
	const list = document.createElement('div');
	list.dataset.bgeList = '';
	wrapper.append(list);
	item.append(wrapper);
	return item;
}

/**
 * A pattern that records what it was given and whether its cleanup ran
 */
function recorder() {
	const calls: { element: HTMLElement; props: CarouselProps }[] = [];
	const cleaned: HTMLElement[] = [];
	const setup: CarouselPatternSetup = ({ element, props }) => {
		calls.push({ element, props });
		return () => {
			cleaned.push(element);
		};
	};
	return { setup, calls, cleaned };
}

/**
 * An image item that opens a modal: the button, and the picture next to it in
 * the same `[data-bge]` container
 */
function popup(): { container: HTMLElement; button: HTMLButtonElement } {
	const container = document.createElement('div');
	container.dataset.bge = '';
	const wrap = document.createElement('div');
	const button = document.createElement('button');
	button.setAttribute('command', 'show-modal');
	wrap.append(button);
	const picture = document.createElement('picture');
	picture.append(document.createElement('img'));
	container.append(wrap, picture);
	return { container, button };
}

let warn: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
	warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
	for (const runtime of getRuntimes()) {
		runtime.destroy();
	}
	const registry: unknown = Reflect.get(document, REGISTRY_KEY);
	if (registry && typeof registry === 'object' && 'entries' in registry) {
		const { entries } = registry as { entries: unknown[] };
		entries.splice(0);
	}
	document.body.replaceChildren();
	vi.restoreAllMocks();
});

describe('carousel props', () => {
	test('reads the saved settings of the wrapper', () => {
		const { setup, calls } = recorder();
		document.body.append(
			carousel({
				pattern: 'p',
				autoplay: 'true',
				loop: 'rewind',
				perView: '2.5',
				slidesPerMove: '2',
				accessibleName: 'Products',
			}),
		);

		initBurgerEditorRuntime({
			carousel: { patterns: [{ name: 'p', label: 'P', module: setup }] },
			imageModal: false,
		});

		expect(calls.map((call) => call.props)).toStrictEqual([
			{
				pattern: 'p',
				autoplay: true,
				loop: 'rewind',
				slidesPerView: 2.5,
				slidesPerMove: 2,
				accessibleName: 'Products',
			},
		]);
	});

	test('passes the [data-bgi="carousel"] element', () => {
		const { setup, calls } = recorder();
		const item = carousel({ pattern: 'p' });
		document.body.append(item);

		initBurgerEditorRuntime({
			carousel: { patterns: [{ name: 'p', label: 'P', module: setup }] },
			imageModal: false,
		});

		expect(calls.map((call) => call.element)).toStrictEqual([item]);
	});

	test('uses the defaults for missing settings', () => {
		const { setup, calls } = recorder();
		document.body.append(carousel({ pattern: 'p' }));

		initBurgerEditorRuntime({
			carousel: { patterns: [{ name: 'p', label: 'P', module: setup }] },
			imageModal: false,
		});

		expect(calls[0]?.props).toStrictEqual({
			pattern: 'p',
			autoplay: false,
			loop: 'none',
			slidesPerView: 1,
			slidesPerMove: 1,
			accessibleName: '',
		});
	});

	test.each([
		['a boolean loop', { loop: 'true' }, { loop: 'none' }],
		['an unknown loop', { loop: 'forever' }, { loop: 'none' }],
		['an autoplay that is not true', { autoplay: 'yes' }, { autoplay: false }],
		['a per-view that is not a number', { perView: 'abc' }, { slidesPerView: 1 }],
		['a per-view below 1', { perView: '0.5' }, { slidesPerView: 1 }],
		['an infinite per-view', { perView: 'Infinity' }, { slidesPerView: 1 }],
		['a fractional slides-per-move', { slidesPerMove: '1.5' }, { slidesPerMove: 1 }],
		['a slides-per-move below 1', { slidesPerMove: '0' }, { slidesPerMove: 1 }],
		['an empty per-view', { perView: '' }, { slidesPerView: 1 }],
	] as const)('uses the default for %s', (_, attributes, expected) => {
		const { setup, calls } = recorder();
		document.body.append(carousel({ pattern: 'p', ...attributes }));

		initBurgerEditorRuntime({
			carousel: { patterns: [{ name: 'p', label: 'P', module: setup }] },
			imageModal: false,
		});

		expect(calls[0]?.props).toMatchObject(expected);
	});

	test.each([
		['loop: infinite', { loop: 'infinite' }, { loop: 'infinite' }],
		['loop: none', { loop: 'none' }, { loop: 'none' }],
		['an integer slides-per-move', { slidesPerMove: '3' }, { slidesPerMove: 3 }],
	] as const)('reads %s', (_, attributes, expected) => {
		const { setup, calls } = recorder();
		document.body.append(carousel({ pattern: 'p', ...attributes }));

		initBurgerEditorRuntime({
			carousel: { patterns: [{ name: 'p', label: 'P', module: setup }] },
			imageModal: false,
		});

		expect(calls[0]?.props).toMatchObject(expected);
	});

	test('reads the item itself as the wrapper when there is no slide list', () => {
		const { setup, calls } = recorder();
		const item = document.createElement('div');
		item.dataset.bgi = 'carousel';
		item.dataset.bgeAutoplay = 'true';
		document.body.append(item);

		initBurgerEditorRuntime({
			carousel: { patterns: [{ name: 'p', label: 'P', module: setup }] },
			imageModal: false,
		});

		expect(calls[0]?.props.autoplay).toBe(true);
	});

	test('skips a [data-bgi="carousel"] that is not an HTML element', () => {
		const { setup, calls } = recorder();
		const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
		const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
		g.dataset.bgi = 'carousel';
		svg.append(g);
		document.body.append(svg);

		initBurgerEditorRuntime({
			carousel: { patterns: [{ name: 'p', label: 'P', module: setup }] },
			imageModal: false,
		});

		expect(calls).toHaveLength(0);
	});

	test('passes frozen props', () => {
		const { setup, calls } = recorder();
		document.body.append(carousel({ pattern: 'p' }));

		initBurgerEditorRuntime({
			carousel: { patterns: [{ name: 'p', label: 'P', module: setup }] },
			imageModal: false,
		});

		expect(Object.isFrozen(calls[0]?.props)).toBe(true);
	});
});

describe('pattern resolution', () => {
	test('uses the first pattern for a carousel without data-bge-pattern', () => {
		const first = recorder();
		const second = recorder();
		document.body.append(carousel());

		initBurgerEditorRuntime({
			carousel: {
				patterns: [
					{ name: 'first', label: 'First', module: first.setup },
					{ name: 'second', label: 'Second', module: second.setup },
				],
			},
			imageModal: false,
		});

		expect(first.calls.map((call) => call.props.pattern)).toStrictEqual(['first']);
		expect(second.calls).toHaveLength(0);
	});

	test('treats an empty data-bge-pattern as missing', () => {
		const first = recorder();
		document.body.append(carousel({ pattern: '' }));

		initBurgerEditorRuntime({
			carousel: { patterns: [{ name: 'first', label: 'First', module: first.setup }] },
			imageModal: false,
		});

		expect(first.calls.map((call) => call.props.pattern)).toStrictEqual(['first']);
	});

	test('runs the pattern the carousel saved', () => {
		const first = recorder();
		const second = recorder();
		document.body.append(carousel({ pattern: 'second' }));

		initBurgerEditorRuntime({
			carousel: {
				patterns: [
					{ name: 'first', label: 'First', module: first.setup },
					{ name: 'second', label: 'Second', module: second.setup },
				],
			},
			imageModal: false,
		});

		expect(first.calls).toHaveLength(0);
		expect(second.calls).toHaveLength(1);
	});

	test('warns about an unregistered pattern and runs the registered native', () => {
		const fallback = recorder();
		document.body.append(carousel({ pattern: 'gone' }));

		initBurgerEditorRuntime({
			carousel: {
				patterns: [{ name: 'native', label: 'Native', module: fallback.setup }],
			},
			imageModal: false,
		});

		expect(warn).toHaveBeenCalledWith(
			expect.stringMatching(
				/"gone" is not a registered pattern; running "native" instead/,
			),
			expect.anything(),
		);
		// The saved name is passed as it is: the fallback changes the implementation only
		expect(fallback.calls.map((call) => call.props.pattern)).toStrictEqual(['gone']);
	});

	test('warns about an unregistered pattern and leaves it to the HTML and CSS without native', () => {
		const other = recorder();
		const item = carousel({ pattern: 'gone' });
		document.body.append(item);
		const html = item.outerHTML;

		initBurgerEditorRuntime({
			carousel: { patterns: [{ name: 'other', label: 'Other', module: other.setup }] },
			imageModal: false,
		});

		expect(warn).toHaveBeenCalledWith(
			expect.stringMatching(
				/"gone" is not a registered pattern; leaving it to the HTML and CSS/,
			),
			expect.anything(),
		);
		expect(other.calls).toHaveLength(0);
		expect(item.outerHTML).toBe(html);
	});

	test.each([
		['a built-in name', 'native'],
		['an object without a module', { name: 'native', label: 'Native' }],
		['a module specifier', { name: 'native', label: 'Native', module: './native.js' }],
	] as const)('warns about a pattern with no implementation: %s', (_, entry) => {
		document.body.append(carousel({ pattern: 'native' }));

		initBurgerEditorRuntime({ carousel: { patterns: [entry] }, imageModal: false });

		expect(warn).toHaveBeenCalledWith(
			expect.stringContaining('"native" has no implementation'),
			expect.anything(),
		);
	});

	test('warns about the default native when the patterns are omitted', () => {
		document.body.append(carousel());

		initBurgerEditorRuntime({ imageModal: false });

		expect(warn).toHaveBeenCalledWith(
			expect.stringContaining('"native" has no implementation'),
			expect.anything(),
		);
	});

	test('falls back to the registered native for a listed pattern without implementation', () => {
		const fallback = recorder();
		document.body.append(carousel({ pattern: 'cards' }));

		initBurgerEditorRuntime({
			carousel: {
				patterns: [
					{ name: 'cards', label: 'Cards', module: './cards.js' },
					{ name: 'native', label: 'Native', module: fallback.setup },
				],
			},
			imageModal: false,
		});

		expect(warn).toHaveBeenCalledWith(
			expect.stringMatching(/"cards" has no implementation; running "native" instead/),
			expect.anything(),
		);
		expect(fallback.calls).toHaveLength(1);
	});
});

describe('configuration', () => {
	test('rejects an empty patterns list', () => {
		expect(() =>
			initBurgerEditorRuntime({ carousel: { patterns: [] }, imageModal: false }),
		).toThrow(/at least one pattern/);
		expect(getRuntimes()).toStrictEqual([]);
	});

	test('rejects a name that appears twice', () => {
		expect(() =>
			initBurgerEditorRuntime({
				carousel: { patterns: ['native', { name: 'native', label: 'Native' }] },
				imageModal: false,
			}),
		).toThrow(/"native" more than once/);
	});

	test.each([
		['an empty name', ''],
		['an object with an empty name', { name: '', label: 'X' }],
		[
			'a module that is neither a string nor a function',
			{ name: 'x', label: 'X', module: 1 },
		],
		['null', null],
		['a number', 1],
	])('rejects %s', (_, entry) => {
		expect(() =>
			initBurgerEditorRuntime({
				carousel: { patterns: [entry as never] },
				imageModal: false,
			}),
		).toThrow(/patterns\[0\]/);
	});

	test('rejects patterns that are not an array', () => {
		expect(() =>
			initBurgerEditorRuntime({
				carousel: { patterns: 'native' as never },
				imageModal: false,
			}),
		).toThrow(/carousel\.patterns must be an array/);
	});

	test.each([
		['a string', 'body'],
		['a document fragment', document.createDocumentFragment()],
	])('rejects a root that is %s', (_, root) => {
		expect(() =>
			initBurgerEditorRuntime({ root: root as never, imageModal: false }),
		).toThrow(/root must be a Document, an Element or a ShadowRoot/);
		expect(getRuntimes()).toStrictEqual([]);
	});
});

describe('lifecycle', () => {
	test('returns a handle with the root', () => {
		const runtime = initBurgerEditorRuntime({ imageModal: false });

		expect(runtime.root).toBe(document);
	});

	test('destroy runs every cleanup synchronously, the last set up first, and returns nothing', () => {
		const { setup, cleaned } = recorder();
		const items = [carousel({ pattern: 'p' }), carousel({ pattern: 'p' })];
		document.body.append(...items);
		const runtime = initBurgerEditorRuntime({
			carousel: { patterns: [{ name: 'p', label: 'P', module: setup }] },
			imageModal: false,
		});

		const result: unknown = runtime.destroy();

		expect(result).toBeUndefined();
		expect(cleaned).toStrictEqual(items.toReversed());
	});

	test('destroy does nothing the second time', () => {
		const { setup, cleaned } = recorder();
		document.body.append(carousel({ pattern: 'p' }));
		const runtime = initBurgerEditorRuntime({
			carousel: { patterns: [{ name: 'p', label: 'P', module: setup }] },
			imageModal: false,
		});

		runtime.destroy();
		runtime.destroy();

		expect(cleaned).toHaveLength(1);
	});

	test('destroy releases the root for another runtime', () => {
		initBurgerEditorRuntime({ imageModal: false }).destroy();

		expect(() => initBurgerEditorRuntime({ imageModal: false })).not.toThrow();
	});

	test('destroy works after the root is detached', () => {
		const { setup, cleaned } = recorder();
		const root = document.createElement('div');
		const item = carousel({ pattern: 'p' });
		root.append(item);
		document.body.append(root);
		const runtime = initBurgerEditorRuntime({
			root,
			carousel: { patterns: [{ name: 'p', label: 'P', module: setup }] },
			imageModal: false,
		});
		root.remove();

		runtime.destroy();

		expect(cleaned).toStrictEqual([item]);
		expect(getRuntimes()).toStrictEqual([]);
	});

	test('init sets up a carousel added later and skips the ones set up already', () => {
		const { setup, calls } = recorder();
		const first = carousel({ pattern: 'p' });
		document.body.append(first);
		const runtime = initBurgerEditorRuntime({
			carousel: { patterns: [{ name: 'p', label: 'P', module: setup }] },
			imageModal: false,
		});
		const added = document.createElement('section');
		const second = carousel({ pattern: 'p' });
		added.append(second);
		document.body.append(added);

		runtime.init(document.body);

		expect(calls.map((call) => call.element)).toStrictEqual([first, second]);
	});

	test('init sets up the element itself when it is a carousel', () => {
		const { setup, calls } = recorder();
		const runtime = initBurgerEditorRuntime({
			carousel: { patterns: [{ name: 'p', label: 'P', module: setup }] },
			imageModal: false,
		});
		const item = carousel({ pattern: 'p' });
		document.body.append(item);

		runtime.init(item);

		expect(calls.map((call) => call.element)).toStrictEqual([item]);
	});

	test('init rejects an element outside the root', () => {
		const root = document.createElement('div');
		const outside = document.createElement('div');
		document.body.append(root, outside);
		const runtime = initBurgerEditorRuntime({ root, imageModal: false });

		expect(() => runtime.init(outside)).toThrow(/outside/);
	});

	test('init rejects a call after destroy', () => {
		const runtime = initBurgerEditorRuntime({ imageModal: false });
		runtime.destroy();

		expect(() => runtime.init(document.body)).toThrow(/destroyed/);
	});

	test('a setup that does not return a function fails the initialization and undoes it', () => {
		const { setup, cleaned } = recorder();
		const first = carousel({ pattern: 'p' });
		document.body.append(first, carousel({ pattern: 'bad' }));

		expect(() =>
			initBurgerEditorRuntime({
				carousel: {
					patterns: [
						{ name: 'p', label: 'P', module: setup },
						{
							name: 'bad',
							label: 'Bad',
							module: (() => Promise.resolve()) as unknown as CarouselPatternSetup,
						},
					],
				},
				imageModal: false,
			}),
		).toThrow(/"bad" must return a function/);
		expect(cleaned).toStrictEqual([first]);
		expect(getRuntimes()).toStrictEqual([]);
	});

	test('a setup that throws fails the initialization and releases the root', () => {
		document.body.append(carousel({ pattern: 'bad' }));
		const error = new Error('broken');

		expect(() =>
			initBurgerEditorRuntime({
				carousel: {
					patterns: [
						{
							name: 'bad',
							label: 'Bad',
							module: () => {
								throw error;
							},
						},
					],
				},
				imageModal: false,
			}),
		).toThrow(error);
		expect(() => initBurgerEditorRuntime({ imageModal: false })).not.toThrow();
	});

	test('a setup that fails keeps what it changed itself', () => {
		const item = carousel({ pattern: 'bad' });
		document.body.append(item);
		const bad = (({ element }) => {
			element.dataset.changed = '';
			return Promise.resolve();
		}) as unknown as CarouselPatternSetup;

		expect(() =>
			initBurgerEditorRuntime({
				carousel: { patterns: [{ name: 'bad', label: 'Bad', module: bad }] },
				imageModal: false,
			}),
		).toThrow(/must return a function/);
		expect(item.dataset.changed).toBe('');
	});

	test('init runs a carousel again after its setup failed', () => {
		let attempts = 0;
		const flaky: CarouselPatternSetup = () => {
			attempts += 1;
			if (attempts === 1) {
				throw new Error('not ready');
			}
			return () => {};
		};
		const runtime = initBurgerEditorRuntime({
			carousel: { patterns: [{ name: 'flaky', label: 'Flaky', module: flaky }] },
			imageModal: false,
		});
		const item = carousel({ pattern: 'flaky' });
		document.body.append(item);

		expect(() => runtime.init(item)).toThrow('not ready');
		runtime.init(item);

		expect(attempts).toBe(2);
	});

	test('init keeps the carousels it set up before the one whose setup fails', () => {
		const ok = recorder();
		const runtime = initBurgerEditorRuntime({
			carousel: {
				patterns: [
					{ name: 'ok', label: 'Ok', module: ok.setup },
					{
						name: 'bad',
						label: 'Bad',
						module: () => {
							throw new Error('not ready');
						},
					},
				],
			},
			imageModal: false,
		});
		const added = document.createElement('div');
		const first = carousel({ pattern: 'ok' });
		added.append(first, carousel({ pattern: 'bad' }));
		document.body.append(added);

		expect(() => runtime.init(added)).toThrow('not ready');

		expect(ok.calls.map(({ element }) => element)).toStrictEqual([first]);
		expect(ok.cleaned).toStrictEqual([]);
		runtime.destroy();
		expect(ok.cleaned).toStrictEqual([first]);
	});

	test('destroy runs every cleanup, releases the root and rethrows the first error when cleanups throw', () => {
		const ok = recorder();
		const first = new Error('first');
		const second = new Error('second');
		const errors = [first, second];
		const bad: CarouselPatternSetup = () => () => {
			throw errors.shift();
		};
		document.body.append(
			carousel({ pattern: 'ok' }),
			carousel({ pattern: 'bad' }),
			carousel({ pattern: 'bad' }),
		);
		const runtime = initBurgerEditorRuntime({
			carousel: {
				patterns: [
					{ name: 'ok', label: 'OK', module: ok.setup },
					{ name: 'bad', label: 'Bad', module: bad },
				],
			},
			imageModal: false,
		});

		// The cleanups run in reverse, so the last carousel's error is the first one
		expect(() => runtime.destroy()).toThrow(first);
		expect(errors).toStrictEqual([]);
		expect(ok.cleaned).toHaveLength(1);
		expect(getRuntimes()).toStrictEqual([]);
	});
});

describe('ownership', () => {
	test('rejects the same root', () => {
		initBurgerEditorRuntime({ imageModal: false });

		expect(() => initBurgerEditorRuntime({ imageModal: false })).toThrow(/already/);
	});

	test.each([
		['an ancestor', 'inner', 'outer'],
		['a descendant', 'outer', 'inner'],
	] as const)('rejects a root that is %s of a managed root', (_, managed, rejected) => {
		const roots = {
			outer: document.createElement('div'),
			inner: document.createElement('div'),
		};
		roots.outer.append(roots.inner);
		document.body.append(roots.outer);
		initBurgerEditorRuntime({ root: roots[managed], imageModal: false });

		expect(() =>
			initBurgerEditorRuntime({ root: roots[rejected], imageModal: false }),
		).toThrow(/already/);
	});

	test('changes nothing when it rejects a root', () => {
		const { setup, calls } = recorder();
		const root = document.createElement('div');
		const modal = popup();
		root.append(carousel({ pattern: 'p' }), modal.container);
		document.body.append(root);
		initBurgerEditorRuntime({ root, imageModal: false, carousel: { patterns: ['p'] } });
		warn.mockClear();

		expect(() =>
			initBurgerEditorRuntime({
				root,
				carousel: { patterns: [{ name: 'p', label: 'P', module: setup }] },
			}),
		).toThrow();
		expect(calls).toHaveLength(0);
		expect(warn).not.toHaveBeenCalled();
		expect(modal.container.querySelector('dialog')).toBeNull();
	});

	test('accepts sibling roots', () => {
		const a = document.createElement('div');
		const b = document.createElement('div');
		document.body.append(a, b);
		initBurgerEditorRuntime({ root: a, imageModal: false });

		expect(() => initBurgerEditorRuntime({ root: b, imageModal: false })).not.toThrow();
	});

	test('rejects a root that is not connected', () => {
		expect(() =>
			initBurgerEditorRuntime({ root: document.createElement('div'), imageModal: false }),
		).toThrow(/not connected/);
	});

	test('rejects a root that another bundle manages', () => {
		initBurgerEditorRuntime({ root: document.body, imageModal: false }).destroy();
		const registry = Reflect.get(document, REGISTRY_KEY) as { entries: unknown[] };
		const other: BurgerEditorRuntime = {
			root: document.body,
			init() {},
			destroy() {},
		};
		registry.entries.push({ root: document.body, token: {}, runtime: other });

		expect(() => initBurgerEditorRuntime({ imageModal: false })).toThrow(/already/);
		expect(getRuntimes()).toStrictEqual([other]);
	});

	test('rejects a registry of another protocol', () => {
		const doc = document.implementation.createHTMLDocument();
		Object.defineProperty(doc, REGISTRY_KEY, { value: { protocol: 999, entries: [] } });

		expect(() => initBurgerEditorRuntime({ root: doc, imageModal: false })).toThrow(
			/protocol/,
		);
	});

	test('getRuntimes rejects a registry of another protocol', () => {
		// The registry on the document cannot be replaced, so its protocol is changed
		initBurgerEditorRuntime({ imageModal: false }).destroy();
		const registry = Reflect.get(document, REGISTRY_KEY) as { protocol: number };
		const protocol = registry.protocol;
		registry.protocol = 999;
		try {
			expect(() => getRuntimes()).toThrow(/protocol/);
		} finally {
			registry.protocol = protocol;
		}
	});

	test('init rejects an element that another runtime manages after its root is attached again', () => {
		const main = document.createElement('main');
		document.body.append(main);
		initBurgerEditorRuntime({ root: main, imageModal: false });
		main.remove();
		const runtime = initBurgerEditorRuntime({ imageModal: false });
		document.body.append(main);

		expect(() => runtime.init(main)).toThrow(/Another runtime manages this element/);
	});

	describe('with the built bundle as another copy', () => {
		test('the bundle refuses a root this copy manages', () => {
			initBurgerEditorRuntime({ imageModal: false });

			expect(() => bundled.initBurgerEditorRuntime({ imageModal: false })).toThrow(
				/already/,
			);
		});

		test('each copy lists the runtimes of the other', () => {
			const mine = initBurgerEditorRuntime({ imageModal: false });

			expect(bundled.getRuntimes()).toStrictEqual([mine]);
		});

		test('the bundle can manage the root after this copy destroys its runtime', () => {
			initBurgerEditorRuntime({ imageModal: false }).destroy();
			const theirs = bundled.initBurgerEditorRuntime({ imageModal: false });

			expect(getRuntimes()).toStrictEqual([theirs]);
		});
	});
});

describe('shadow DOM', () => {
	test('manages a shadow root apart from the document', () => {
		const { setup, calls } = recorder();
		const host = document.createElement('div');
		document.body.append(host, carousel({ pattern: 'p' }));
		const shadow = host.attachShadow({ mode: 'open' });
		const inside = carousel({ pattern: 'p' });
		shadow.append(inside);
		const patterns = [{ name: 'p', label: 'P', module: setup }];

		const outer = initBurgerEditorRuntime({ carousel: { patterns }, imageModal: false });
		const inner = initBurgerEditorRuntime({
			root: shadow,
			carousel: { patterns },
			imageModal: false,
		});

		expect(calls.map((call) => call.element)).toHaveLength(2);
		expect(calls.at(-1)?.element).toBe(inside);
		expect(getRuntimes()).toStrictEqual([outer, inner]);
	});

	test('rejects an element inside a managed shadow root', () => {
		const host = document.createElement('div');
		document.body.append(host);
		const shadow = host.attachShadow({ mode: 'open' });
		const inner = document.createElement('div');
		shadow.append(inner);
		initBurgerEditorRuntime({ root: shadow, imageModal: false });

		expect(() => initBurgerEditorRuntime({ root: inner, imageModal: false })).toThrow(
			/already/,
		);
	});
});

describe('getRuntimes', () => {
	test('returns [] when nothing runs', () => {
		expect(getRuntimes()).toStrictEqual([]);
	});

	test('returns a new array each time', () => {
		const runtime = initBurgerEditorRuntime({ imageModal: false });
		const list = getRuntimes();
		list.splice(0);

		expect(getRuntimes()).toStrictEqual([runtime]);
		expect(getRuntimes()).not.toBe(getRuntimes());
	});

	test('does not list a runtime of another document', () => {
		const doc = document.implementation.createHTMLDocument();
		const runtime = initBurgerEditorRuntime({ root: doc, imageModal: false });

		expect(getRuntimes()).toStrictEqual([]);
		runtime.destroy();
	});
});

describe('image modal', () => {
	test('adds a dialog and points the button at it', () => {
		const { container, button } = popup();
		document.body.append(container);

		initBurgerEditorRuntime({ imageModal: { closeButtonLabel: 'Close' } });

		const dialog = container.querySelector('dialog');
		expect(button.getAttribute('commandfor')).toBe(dialog?.id);
		expect(dialog?.querySelector('button')?.textContent).toBe('Close');
	});

	test('destroy removes the dialog and the commandfor', () => {
		const { container, button } = popup();
		document.body.append(container);
		const runtime = initBurgerEditorRuntime();

		runtime.destroy();

		expect(container.querySelector('dialog')).toBeNull();
		expect(button.hasAttribute('commandfor')).toBe(false);
	});

	test('sets up only the buttons in the root', () => {
		const inside = popup();
		const outside = popup();
		const root = document.createElement('div');
		root.append(inside.container);
		document.body.append(root, outside.container);

		initBurgerEditorRuntime({ root });

		expect(inside.container.querySelector('dialog')).not.toBeNull();
		expect(outside.container.querySelector('dialog')).toBeNull();
	});

	test('init adds a dialog once', () => {
		const { container } = popup();
		document.body.append(container);
		const runtime = initBurgerEditorRuntime();

		runtime.init(document.body);

		expect(container.querySelectorAll('dialog')).toHaveLength(1);
	});

	test('destroy restores a commandfor the button had', () => {
		const { container, button } = popup();
		button.setAttribute('commandfor', 'own');
		document.body.append(container);
		const runtime = initBurgerEditorRuntime();

		runtime.destroy();

		expect(button.getAttribute('commandfor')).toBe('own');
	});

	test('applies the selector and closedby of the configuration', () => {
		const { container, button } = popup();
		delete container.dataset.bge;
		container.classList.add('custom');
		document.body.append(container);

		initBurgerEditorRuntime({ imageModal: { selector: '.custom', closedby: 'none' } });

		const dialog = container.querySelector('dialog');
		expect(button.getAttribute('commandfor')).toBe(dialog?.id);
		expect(dialog?.getAttribute('closedby')).toBe('none');
	});

	test('warns about a button without a picture and sets it up in a later init', () => {
		const { container } = popup();
		const picture = container.querySelector('picture');
		picture?.remove();
		document.body.append(container);
		const runtime = initBurgerEditorRuntime();

		expect(warn).toHaveBeenCalledWith(
			expect.stringContaining('picture element not found'),
			container,
		);
		expect(container.querySelector('dialog')).toBeNull();

		if (picture) {
			container.append(picture);
		}
		runtime.init(container);

		expect(container.querySelector('dialog')).not.toBeNull();
	});

	test('warns about a button outside a container', () => {
		const button = document.createElement('button');
		button.setAttribute('command', 'show-modal');
		document.body.append(button);

		initBurgerEditorRuntime();

		expect(warn).toHaveBeenCalledWith(
			expect.stringContaining('container not found'),
			button,
		);
		expect(button.hasAttribute('commandfor')).toBe(false);
	});

	test('imageModal: false leaves the buttons alone', () => {
		const { container, button } = popup();
		document.body.append(container);

		initBurgerEditorRuntime({ imageModal: false });

		expect(container.querySelector('dialog')).toBeNull();
		expect(button.hasAttribute('commandfor')).toBe(false);
	});
});

describe('the saved HTML of the carousel item', () => {
	const CONFIG: Config = {
		classList: [],
		googleMapsApiKey: null,
		sampleImagePath: '',
		sampleFilePath: '',
		stylesheets: [],
	};

	/**
	 * The real carousel item of `@burger-editor/blocks`, filled by the same
	 * `toItemData` the editor saves with. When the saved shape changes, this test
	 * follows it
	 * @param settings - the editor state to change
	 */
	async function savedCarousel(settings: Record<string, unknown>) {
		const seed = items.carousel;
		const item = Item.create('carousel', new Map([['carousel', seed]]), CONFIG);
		const state = seed.toEditorState?.(item.export(), CONFIG) as Record<string, unknown>;
		const data = await seed.toItemData?.({ ...state, ...settings }, CONFIG);
		if (data) {
			item.import(data);
		}
		document.body.append(item.el);
		return item.el;
	}

	test('reads the settings the template saves', async () => {
		// Behavior change: the slides per view is saved as slidesPerView, the name CarouselProps uses
		const element = await savedCarousel({ slidesPerView: 3, autoplay: true });
		// const element = await savedCarousel({ perView: 3, autoplay: true }); // previous
		const { setup, calls } = recorder();

		initBurgerEditorRuntime({
			// Behavior change: the editor saves the pattern name, here the default native
			carousel: { patterns: [{ name: 'native', label: 'Native', module: setup }] },
			// carousel: { patterns: [{ name: 'p', label: 'P', module: setup }] }, // previous
			imageModal: false,
		});

		expect(calls).toHaveLength(1);
		expect(calls[0]?.element).toBe(element);
		// Behavior change: the saved pattern is native, whose useProps has slidesPerView only, so autoplay is saved as the default
		expect(calls[0]?.props).toStrictEqual({
			pattern: 'native',
			autoplay: false,
			loop: 'none',
			slidesPerView: 3,
			slidesPerMove: 1,
			accessibleName: '',
		});
		// expect(calls[0]?.props).toStrictEqual({ // previous
		// 	pattern: 'p', // previous
		// 	autoplay: true, // previous
		// 	// The template saves a boolean loop, which is outside the type // previous
		// 	loop: 'none', // previous
		// 	slidesPerView: 3, // previous
		// 	slidesPerMove: 1, // previous
		// 	accessibleName: '', // previous
		// }); // previous
	});
});

describe('the saved HTML and CarouselProps', () => {
	test('reads back every property the editor saves with the real template', async () => {
		const props: CarouselProps = {
			pattern: 'all',
			autoplay: true,
			loop: 'rewind',
			slidesPerView: 2.5,
			slidesPerMove: 2,
			accessibleName: 'Seasons',
		};
		const config: Config = {
			classList: [],
			googleMapsApiKey: null,
			sampleImagePath: '',
			sampleFilePath: '',
			stylesheets: [],
			itemOptions: {
				carousel: {
					patterns: [
						{
							name: 'all',
							label: 'All',
							useProps: [
								'autoplay',
								'loop',
								'slidesPerView',
								'slidesPerMove',
								'accessibleName',
							],
						},
					],
				},
			},
		};
		const seed = items.carousel;
		const item = Item.create('carousel', new Map([['carousel', seed]]), config);
		const { toEditorState, toItemData } = seed;
		if (!toEditorState || !toItemData) {
			throw new Error('the carousel item converts its editor state');
		}
		const state = toEditorState(item.export(), config) as Record<string, unknown>;
		item.import(await toItemData({ ...state, ...props, alt: [['A']] }, config));
		document.body.append(item.el);
		const { setup, calls } = recorder();

		initBurgerEditorRuntime({
			carousel: { patterns: [{ name: 'all', label: 'All', module: setup }] },
			imageModal: false,
		});

		expect(calls[0]?.props).toStrictEqual(props);
	});
});

describe('native', () => {
	test('changes nothing and returns a cleanup', () => {
		const item = carousel({ pattern: 'native' });
		document.body.append(item);
		const html = item.outerHTML;

		const cleanup = native({
			element: item,
			props: {
				pattern: 'native',
				autoplay: false,
				loop: 'none',
				slidesPerView: 1,
				slidesPerMove: 1,
				accessibleName: '',
			},
		});
		cleanup();

		expect(typeof cleanup).toBe('function');
		expect(item.outerHTML).toBe(html);
	});
});
