import type { CarouselPatternSetup } from './types.js';

import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { getRuntimes, initBurgerEditorRuntime } from './index.js';

/**
 * A block in the shape of the saved HTML: a container whose frame holds one group
 * with one item
 * @param content - the HTML in the item
 */
function block(content = ''): string {
	return `<div data-bge-container="grid:2"><div data-bge-container-frame><div data-bge-group><div data-bge-item>${content}</div></div></div></div>`;
}

/**
 * @param html - the HTML of one element
 */
function element(html: string): HTMLElement {
	const host = document.createElement('div');
	host.innerHTML = html;
	return host.firstElementChild as HTMLElement;
}

/**
 * Makes the page one block with `content` in its item
 * @param content - the HTML in the item
 * @returns the item
 */
function page(content = ''): HTMLElement {
	document.body.innerHTML = block(content);
	return document.querySelector<HTMLElement>('[data-bge-item]')!;
}

/**
 * Waits until the observer has been told of the changes, and until the next task.
 * The first await lets the observer run first, so that a timer it starts fires
 * before the one of this function
 */
async function settled(): Promise<void> {
	await Promise.resolve();
	await new Promise((resolve) => setTimeout(resolve));
}

/**
 * A carousel pattern that records the elements it was given
 */
function recorder() {
	const calls: HTMLElement[] = [];
	const setup: CarouselPatternSetup = ({ element: carousel }) => {
		calls.push(carousel);
		return () => {};
	};
	return { setup, calls };
}

/**
 * A runtime with one carousel pattern and no image modal
 * @param setup - the pattern
 */
function withCarousels(setup: CarouselPatternSetup) {
	return initBurgerEditorRuntime({
		carousel: { patterns: [{ name: 'p', label: 'P', module: setup }] },
		imageModal: false,
	});
}

/**
 * Checks the report of one change. The elements are compared by identity:
 * `toHaveBeenCalledWith()` would take any element with the same markup
 * @param call - the arguments of one `console.error` call
 * @param message - a part of the message
 * @param reported - the element the report is about
 * @param item - the item it was in
 */
function expectReport(
	call: unknown[] | undefined,
	message: string,
	reported: Element,
	item: Element,
) {
	expect(call).toHaveLength(3);
	expect(call![0]).toContain(message);
	expect(call![1]).toBe(reported);
	expect(call![2]).toBe(item);
}

let error: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
	error = vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
	for (const runtime of getRuntimes()) {
		runtime.destroy();
	}
	document.body.replaceChildren();
	vi.restoreAllMocks();
});

describe('a block structure inserted into an item', () => {
	test('is removed before the next paint and reported with the item', async () => {
		const item = page('<p>Before</p>');
		initBurgerEditorRuntime();
		const nested = element(block('<p>Nested</p>'));
		const inItemAtPaint = new Promise<boolean>((resolve) => {
			requestAnimationFrame(() => resolve(item.contains(nested)));
		});

		item.append(nested);
		await Promise.resolve();

		expect(item.contains(nested)).toBe(false);
		expect(await inItemAtPaint).toBe(false);
		expect(item.innerHTML).toBe('<p>Before</p>');
		expect(error).toHaveBeenCalledTimes(1);
		expectReport(error.mock.calls[0], '[BurgerEditor]', nested, item);
	});

	test('keeps the element it came in, and the content next to it', async () => {
		const item = page('<p>Before</p>');
		initBurgerEditorRuntime();

		item.insertAdjacentHTML(
			'beforeend',
			`<div class="widget">${block()}<p>Kept</p></div>`,
		);
		await settled();

		expect(item.innerHTML).toBe('<p>Before</p><div class="widget"><p>Kept</p></div>');
		expect(error).toHaveBeenCalledTimes(1);
	});

	test.each([
		['a group on its own', '<div data-bge-group><div data-bge-item><p>x</p></div></div>'],
		['a container without a value', '<div data-bge-container></div>'],
		['a frame on its own', '<div data-bge-container-frame><p>x</p></div>'],
		['an item on its own', '<div data-bge-item><p>x</p></div>'],
	])('removes %s', async (_name, html) => {
		const item = page('<p>Before</p>');
		initBurgerEditorRuntime();

		item.insertAdjacentHTML('beforeend', html);
		await settled();

		expect(item.innerHTML).toBe('<p>Before</p>');
		expect(error).toHaveBeenCalledTimes(1);
	});

	test('removes each structure that came in one element', async () => {
		const item = page();
		initBurgerEditorRuntime();

		item.insertAdjacentHTML(
			'beforeend',
			`<div>${block()}<span>Kept</span>${block()}</div>`,
		);
		await settled();

		expect(item.innerHTML).toBe('<div><span>Kept</span></div>');
		expect(error).toHaveBeenCalledTimes(2);
	});

	test('removes every structure that one change brings in, however many', async () => {
		const item = page();
		initBurgerEditorRuntime();

		item.insertAdjacentHTML('beforeend', block().repeat(150));
		await settled();

		expect(item.childElementCount).toBe(0);
		expect(error).toHaveBeenCalledTimes(150);
	});

	test('removes it however deep in the item it goes', async () => {
		const item = page('<div data-bgi="wysiwyg"><div id="deep"></div></div>');
		initBurgerEditorRuntime();
		const deep = item.querySelector('#deep')!;

		deep.innerHTML = block();
		await settled();

		expect(deep.innerHTML).toBe('');
		expect(error).toHaveBeenCalledTimes(1);
	});

	test('removes a structure that a pattern adds while it is set up', async () => {
		const item = page('<div data-bgi="carousel"></div>');
		withCarousels(({ element: carousel }) => {
			carousel.insertAdjacentHTML('beforeend', block());
			return () => {};
		});
		await settled();

		expect(item.querySelector('[data-bge-container]')).toBeNull();
		expect(error).toHaveBeenCalledTimes(1);
	});

	test('removes it in the root element of the runtime', async () => {
		document.body.innerHTML = `<div id="root">${block()}</div>`;
		initBurgerEditorRuntime({ root: document.querySelector('#root')! });
		const item = document.querySelector('[data-bge-item]')!;

		item.insertAdjacentHTML('beforeend', block());
		await settled();

		expect(item.childElementCount).toBe(0);
	});
});

describe('an attribute added to an element in an item', () => {
	test.each([
		'data-bge-container',
		'data-bge-container-frame',
		'data-bge-group',
		'data-bge-item',
	])('%s: removes the attribute and keeps the element', async (name) => {
		const item = page('<div class="box"><p>x</p></div>');
		initBurgerEditorRuntime();
		const box = item.querySelector('.box')!;

		box.setAttribute(name, '');
		await settled();

		expect(item.innerHTML).toBe('<div class="box"><p>x</p></div>');
		expect(error).toHaveBeenCalledTimes(1);
		expectReport(error.mock.calls[0], name, box, item);
	});

	test('removes both attributes that one script adds', async () => {
		const item = page('<div class="box"><p>x</p></div>');
		initBurgerEditorRuntime();
		const box = item.querySelector('.box')!;

		box.dataset.bgeContainer = '';
		box.dataset.bgeGroup = '';
		await settled();

		expect(item.innerHTML).toBe('<div class="box"><p>x</p></div>');
		expect(error).toHaveBeenCalledTimes(2);
		expectReport(error.mock.calls[0], 'data-bge-container', box, item);
		expectReport(error.mock.calls[1], 'data-bge-group', box, item);
	});

	test('removes only the attribute from an element a script moves and marks', async () => {
		const item = page('<div class="box"><p>x</p></div>');
		initBurgerEditorRuntime();
		const box = item.querySelector('.box')!;
		const wrapper = document.createElement('div');

		item.append(wrapper);
		wrapper.append(box);
		box.dataset.bgeContainer = 'grid:2';
		await settled();

		expect(item.innerHTML).toBe('<div><div class="box"><p>x</p></div></div>');
		expect(error).toHaveBeenCalledTimes(1);
	});

	test('removes the whole element that a script adds and then marks', async () => {
		const item = page();
		initBurgerEditorRuntime();
		const added = document.createElement('div');

		item.append(added);
		added.dataset.bgeContainer = 'grid:2';
		added.innerHTML = '<div data-bge-container-frame><p>x</p></div>';
		await settled();

		expect(item.childElementCount).toBe(0);
		expect(error).toHaveBeenCalledTimes(1);
	});

	test('removes the whole element that a script adds as a group and then marks', async () => {
		const item = page();
		initBurgerEditorRuntime();
		const added = element('<div data-bge-group><p>x</p></div>');

		item.append(added);
		added.dataset.bgeContainer = '';
		await settled();

		expect(item.childElementCount).toBe(0);
		expect(error).toHaveBeenCalledTimes(1);
	});

	test('leaves an attribute that a script takes off again at once', async () => {
		const item = page('<div class="box"></div>');
		initBurgerEditorRuntime();
		const box = item.querySelector('.box')!;

		box.dataset.bgeGroup = '';
		delete box.dataset.bgeGroup;
		await settled();

		expect(error).not.toHaveBeenCalled();
	});

	test('leaves a new value of an attribute the page saved', async () => {
		const item = page(block());
		initBurgerEditorRuntime();
		const nested = item.querySelector('[data-bge-container]')!;

		nested.dataset.bgeContainer = 'grid:3';
		await settled();

		expect(nested.dataset.bgeContainer).toBe('grid:3');
		expect(error).not.toHaveBeenCalled();
		// The guard is watching, which is why the value above stays
		item.insertAdjacentHTML('beforeend', block());
		await settled();
		expect(error).toHaveBeenCalledTimes(1);
	});

	test('removes an attribute that saved nesting did not have', async () => {
		const item = page(block('<p>Saved</p>'));
		initBurgerEditorRuntime();
		const group = item.querySelector('[data-bge-group]')!;

		group.dataset.bgeContainer = '';
		await settled();

		expect(Object.hasOwn(group.dataset, 'bgeContainer')).toBe(false);
		expect(Object.hasOwn(group.dataset, 'bgeGroup')).toBe(true);
		expect(error).toHaveBeenCalledTimes(1);
		expectReport(error.mock.calls[0], 'data-bge-container', group, item);
	});

	test('leaves an attribute added outside items', async () => {
		page();
		initBurgerEditorRuntime();
		const box = document.createElement('div');
		document.body.append(box);
		box.dataset.bgeGroup = '';
		await settled();

		expect(Object.hasOwn(box.dataset, 'bgeGroup')).toBe(true);
		expect(error).not.toHaveBeenCalled();
	});
});

describe('what stays', () => {
	test('nesting the page had, even when a script moves it in the item', async () => {
		const item = page(block('<p>Saved</p>'));
		const nested = item.firstElementChild!;
		initBurgerEditorRuntime();

		const wrapper = document.createElement('div');
		item.append(wrapper);
		wrapper.append(nested);
		await settled();

		expect(wrapper.firstElementChild).toBe(nested);
		expect(nested.querySelector('p')?.textContent).toBe('Saved');
		expect(error).not.toHaveBeenCalled();
	});

	test('a whole block added outside items, nesting included', async () => {
		initBurgerEditorRuntime();
		const added = element(block(block('<p>Saved</p>')));

		document.body.append(added);
		await settled();

		expect(added.querySelector('[data-bge-item] [data-bge-container]')).not.toBeNull();
		expect(error).not.toHaveBeenCalled();
	});

	test('a text added to an item', async () => {
		const item = page();
		initBurgerEditorRuntime();

		item.append('text');
		await settled();

		expect(item.textContent).toBe('text');
		expect(error).not.toHaveBeenCalled();
	});

	test('what is outside the root', async () => {
		document.body.innerHTML = `<div id="root"></div>${block()}`;
		const outside = document.querySelector('[data-bge-item]')!;
		initBurgerEditorRuntime({ root: document.querySelector('#root')! });

		outside.insertAdjacentHTML('beforeend', block());
		await settled();

		expect(outside.childElementCount).toBe(1);
		expect(error).not.toHaveBeenCalled();
	});

	test('what a script moves out of the root before it is looked at', async () => {
		document.body.innerHTML = `<div id="root">${block()}</div><div id="outside">${block()}</div>`;
		const root = document.querySelector('#root')!;
		initBurgerEditorRuntime({ root });
		const nested = element(block());

		root.querySelector('[data-bge-item]')!.append(nested);
		document.querySelector('#outside [data-bge-item]')!.append(nested);
		await settled();

		expect(nested.isConnected).toBe(true);
		expect(error).not.toHaveBeenCalled();
	});

	test('what is inserted after destroy()', async () => {
		const item = page();
		initBurgerEditorRuntime().destroy();

		item.insertAdjacentHTML('beforeend', block());
		await settled();

		expect(item.childElementCount).toBe(1);
		expect(error).not.toHaveBeenCalled();
	});

	test('what is inserted just before destroy()', async () => {
		const item = page();
		const runtime = initBurgerEditorRuntime();

		item.insertAdjacentHTML('beforeend', block());
		runtime.destroy();
		await settled();

		expect(item.childElementCount).toBe(1);
		expect(error).not.toHaveBeenCalled();
	});
});

describe('content of the page put into an item', () => {
	test('a block that a script moves there stays, and is reported once', async () => {
		const item = page();
		initBurgerEditorRuntime();
		const other = element(block('<p>Elsewhere</p>'));
		document.body.append(other);
		await settled();

		item.append(other);
		await settled();

		expect(other.parentElement).toBe(item);
		expect(other.querySelector('p')?.textContent).toBe('Elsewhere');
		expect(error).toHaveBeenCalledTimes(1);
		expectReport(error.mock.calls[0], 'is left', other, item);

		// Reordering it afterwards is silent: it is the page's now
		item.prepend(other);
		await settled();
		expect(error).toHaveBeenCalledTimes(1);
	});

	test('a block that a script moves twice in one change is reported once', async () => {
		const item = page('<div class="wrapper"></div>');
		initBurgerEditorRuntime();
		const other = element(block());
		document.body.append(other);
		await settled();

		item.append(other);
		item.querySelector('.wrapper')!.append(other);
		await settled();

		expect(error).toHaveBeenCalledTimes(1);
	});

	test('a block that a script takes out, and puts into an item later, stays', async () => {
		const item = page();
		initBurgerEditorRuntime();
		const other = element(block('<p>Elsewhere</p>'));
		document.body.append(other);
		await settled();

		other.remove();
		await settled();
		item.append(other);
		await settled();

		expect(other.parentElement).toBe(item);
		expect(error).toHaveBeenCalledTimes(1);
	});

	test('a block from outside the root stays', async () => {
		document.body.innerHTML = `<div id="root">${block()}</div>${block('<p>Elsewhere</p>')}`;
		const root = document.querySelector('#root')!;
		const other = root.nextElementSibling!;
		initBurgerEditorRuntime({ root });
		const item = root.querySelector('[data-bge-item]')!;

		item.append(other);
		await settled();

		expect(other.parentElement).toBe(item);
		expect(error).toHaveBeenCalledTimes(1);
	});

	test.each([
		['an element', (content: Element) => content],
		['its text', (content: Element) => content.firstChild!],
	])('a new group around %s of the page stays', async (_name, take) => {
		const item = page('<p>Kept</p>');
		initBurgerEditorRuntime();
		const wrapper = element('<div data-bge-group></div>');

		wrapper.append(take(item.firstElementChild!));
		item.append(wrapper);
		await settled();

		expect(wrapper.parentElement).toBe(item);
		expect(wrapper.textContent).toBe('Kept');
		expect(error).toHaveBeenCalledTimes(1);
		expectReport(error.mock.calls[0], 'is left', wrapper, item);
	});

	test('content that a script writes again inside a new group stays', async () => {
		const item = page('<p>Kept</p>');
		initBurgerEditorRuntime();

		item.innerHTML = `<div data-bge-group><div data-bge-item>${item.innerHTML}</div></div>`;
		await settled();

		expect(item.textContent).toBe('Kept');
		expect(error).toHaveBeenCalledTimes(1);
		expectReport(error.mock.calls[0], 'is left', item.firstElementChild!, item);
	});

	test('a block written over other content is removed', async () => {
		const item = page('<p>Loading</p>');
		initBurgerEditorRuntime();

		item.innerHTML = block('<p>Loaded</p>');
		await settled();

		expect(item.childElementCount).toBe(0);
		expect(error).toHaveBeenCalledTimes(1);
	});

	test('a removed block that a script shows elsewhere and then moves stays', async () => {
		const item = page();
		initBurgerEditorRuntime();
		const other = element(block('<p>Shown</p>'));
		item.append(other);
		await settled();
		document.body.append(other);
		await settled();

		item.append(other);
		await settled();

		expect(other.parentElement).toBe(item);
		expect(error).toHaveBeenCalledTimes(2);
		expectReport(error.mock.calls[1], 'is left', other, item);
	});

	test('a new group around content from outside the root stays', async () => {
		document.body.innerHTML = `<div id="root">${block()}</div><div id="side"><p>Side</p></div>`;
		const root = document.querySelector('#root')!;
		initBurgerEditorRuntime({ root });
		const item = root.querySelector('[data-bge-item]')!;
		const wrapper = element('<div data-bge-group></div>');

		wrapper.append(document.querySelector('#side p')!);
		item.append(wrapper);
		await settled();

		expect(wrapper.parentElement).toBe(item);
		expect(wrapper.textContent).toBe('Side');
		expect(error).toHaveBeenCalledTimes(1);
	});

	test('content from outside a root that is in a shadow tree stays', async () => {
		document.body.innerHTML = '<div></div>';
		const shadow = document.body.firstElementChild!.attachShadow({ mode: 'open' });
		shadow.innerHTML = `<div id="root">${block()}</div><div id="side">${block('<p>Side</p>')}<p>Text</p></div>`;
		const root = shadow.querySelector('#root')!;
		initBurgerEditorRuntime({ root });
		const item = root.querySelector('[data-bge-item]')!;
		const moved = shadow.querySelector('#side [data-bge-container]')!;
		const wrapper = element('<div data-bge-group></div>');

		wrapper.append(shadow.querySelector('#side > p')!);
		item.append(moved, wrapper);
		await settled();

		expect(moved.parentElement).toBe(item);
		expect(wrapper.textContent).toBe('Text');
		expect(error).toHaveBeenCalledTimes(2);
	});

	test('a block inside a new wrapper is reported once', async () => {
		const item = page();
		initBurgerEditorRuntime();
		const other = element(block());
		document.body.append(other);
		await settled();
		const wrapper = document.createElement('div');

		item.append(wrapper);
		wrapper.append(other);
		await settled();

		expect(error).toHaveBeenCalledTimes(1);
	});

	test('a new structure put into a moved block is still removed', async () => {
		const item = page();
		initBurgerEditorRuntime();
		const other = element(block('<p>Elsewhere</p>'));
		document.body.append(other);
		await settled();
		const added = element(block('<p>New</p>'));

		item.append(other);
		other.querySelector('[data-bge-item]')!.append(added);
		await settled();

		expect(other.parentElement).toBe(item);
		expect(added.isConnected).toBe(false);
	});
});

describe('content added outside items while the runtime runs', () => {
	/**
	 * Adds a block with a nested block, and lets the runtime see it
	 * @returns the nested block
	 */
	async function addBlockWithNesting(): Promise<Element> {
		initBurgerEditorRuntime();
		const added = element(block(block('<p>Saved</p>')));
		document.body.append(added);
		await settled();
		return added.querySelector('[data-bge-item] [data-bge-container]')!;
	}

	test('keeps its nesting when a script moves it in the item', async () => {
		const nested = await addBlockWithNesting();
		const item = nested.parentElement!;
		const wrapper = document.createElement('div');

		item.append(wrapper);
		wrapper.append(nested);
		await settled();

		expect(nested.isConnected).toBe(true);
		expect(error).not.toHaveBeenCalled();
	});

	test('keeps its nesting when a script takes the attribute off and adds it back later', async () => {
		const nested = await addBlockWithNesting();

		nested.dataset.bgeContainer = 'grid:3';
		await settled();
		delete nested.dataset.bgeContainer;
		await settled();
		nested.dataset.bgeContainer = 'grid:4';
		await settled();

		expect(nested.dataset.bgeContainer).toBe('grid:4');
		expect(error).not.toHaveBeenCalled();
	});

	test('removes a structure put into one of its items right after it was added', async () => {
		initBurgerEditorRuntime();
		const added = element(block());
		const late = element(block());

		document.body.append(added);
		added.querySelector('[data-bge-item]')!.append(late);
		await settled();

		expect(late.isConnected).toBe(false);
		expect(added.isConnected).toBe(true);
		expect(error).toHaveBeenCalledTimes(1);
	});
});

describe('saved nesting that a script rewrites', () => {
	test('stays when the item is written again with other text', async () => {
		const item = page(block('<p>Saved</p>'));
		initBurgerEditorRuntime();

		item.innerHTML = item.innerHTML.replace('Saved', '<ruby>Saved</ruby>');
		await settled();

		expect(item.querySelector('[data-bge-container] ruby')?.textContent).toBe('Saved');
		// Not the same as before, so it is reported
		expect(error).toHaveBeenCalledTimes(1);
	});

	test('stays when an element that holds it takes a copy of it', async () => {
		const item = page(`<div class="wrapper">${block('<p>Saved</p>')}</div>`);
		initBurgerEditorRuntime();
		const wrapper = item.querySelector('.wrapper')!;

		wrapper.replaceChildren(wrapper.firstElementChild!.cloneNode(true));
		await settled();

		expect(wrapper.querySelector('[data-bge-container] p')?.textContent).toBe('Saved');
		expect(error).not.toHaveBeenCalled();
	});

	test.each([
		['after', (saved: string) => saved + block('<p>New</p>')],
		['before', (saved: string) => block('<p>New</p>') + saved],
	])('loses a new block written %s it', async (_name, write) => {
		const item = page(block('<p>Saved</p>'));
		initBurgerEditorRuntime();

		item.innerHTML = write(item.innerHTML);
		await settled();

		expect(item.textContent).toBe('Saved');
		expect(item.childElementCount).toBe(1);
		expect(error).toHaveBeenCalledTimes(1);
	});

	test('keeps and reports what a script writes in its place with other text', async () => {
		const item = page(block('<p>Saved</p>'));
		initBurgerEditorRuntime();
		const other = element(block('<p>Other</p>'));

		item.firstElementChild!.remove();
		item.append(other);
		await settled();

		expect(other.parentElement).toBe(item);
		expect(error).toHaveBeenCalledTimes(1);
		expectReport(error.mock.calls[0], 'is left', other, item);
	});

	test('loses a copy added next to it', async () => {
		const item = page(block('<p>Saved</p>'));
		initBurgerEditorRuntime();
		const nested = item.firstElementChild!;

		item.append(nested.cloneNode(true));
		await settled();

		expect(item.childElementCount).toBe(1);
		expect(item.firstElementChild).toBe(nested);
	});

	test('stays, with the new group a script wraps around it', async () => {
		const item = page(block('<p>Saved</p>'));
		initBurgerEditorRuntime();
		const nested = item.firstElementChild!;
		const wrapper = element('<div class="wrapper" data-bge-group></div>');

		item.append(wrapper);
		wrapper.append(nested);
		await settled();

		expect(nested.parentElement).toBe(wrapper);
		expect(wrapper.parentElement).toBe(item);
		expect(Object.hasOwn(wrapper.dataset, 'bgeGroup')).toBe(true);
		expect(error).toHaveBeenCalledTimes(1);
		expectReport(error.mock.calls[0], 'is left', wrapper, item);
	});

	test('loses only what was added when it comes back with more', async () => {
		const item = page(block('<p>Saved</p>'));
		initBurgerEditorRuntime();
		const nested = item.firstElementChild!;

		document.body.append(nested);
		nested
			.querySelector('[data-bge-container-frame]')!
			.insertAdjacentHTML(
				'beforeend',
				'<div data-bge-group><div data-bge-item></div></div>',
			);
		item.append(nested);
		await settled();

		expect(nested.querySelectorAll('[data-bge-group]')).toHaveLength(1);
		expect(nested.textContent).toBe('Saved');
	});
});

describe('init()', () => {
	test('sets up nothing in a structure inserted just before it', () => {
		const item = page();
		const { setup, calls } = recorder();
		const runtime = withCarousels(setup);

		item.insertAdjacentHTML('beforeend', block('<div data-bgi="carousel"></div>'));
		runtime.init(item);

		expect(calls).toStrictEqual([]);
		expect(item.childElementCount).toBe(0);
	});

	test('does nothing with an element that it removes itself', () => {
		const item = page();
		const { setup, calls } = recorder();
		const runtime = withCarousels(setup);
		const nested = element(block('<div data-bgi="carousel"></div>'));
		item.append(nested);

		expect(() => runtime.init(nested)).not.toThrow();

		expect(nested.isConnected).toBe(false);
		expect(calls).toStrictEqual([]);
	});

	test('does nothing with an element it removed before the call', async () => {
		const item = page();
		const { setup, calls } = recorder();
		const runtime = withCarousels(setup);
		const nested = element(block('<div data-bgi="carousel"></div>'));
		item.append(nested);
		await settled();

		expect(() => runtime.init(nested)).not.toThrow();
		expect(() => runtime.init(nested.querySelector('[data-bgi]')!)).not.toThrow();
		expect(calls).toStrictEqual([]);
	});

	test('refuses an element that was never in the root', () => {
		const runtime = initBurgerEditorRuntime();

		expect(() => runtime.init(element(block()))).toThrow('outside the root');
	});

	test('sets up nothing when removing a structure destroys the runtime', () => {
		const item = page();
		const { setup, calls } = recorder();
		const runtime = withCarousels(setup);
		customElements.define(
			'x-destroys-runtime',
			class extends HTMLElement {
				disconnectedCallback() {
					runtime.destroy();
				}
			},
		);

		item.insertAdjacentHTML(
			'beforeend',
			block('<x-destroys-runtime></x-destroys-runtime>'),
		);

		expect(() => runtime.init(item)).toThrow('destroyed');
		expect(calls).toStrictEqual([]);
	});

	test('keeps the nesting of the content it is given', async () => {
		const runtime = initBurgerEditorRuntime();
		const added = element(block(block('<p>Saved</p>')));
		document.body.append(added);
		runtime.init(added);
		const nested = added.querySelector('[data-bge-item] [data-bge-container]')!;

		nested.parentElement!.prepend(nested);
		await settled();

		expect(nested.isConnected).toBe(true);
		expect(error).not.toHaveBeenCalled();
	});
});

describe('setting up', () => {
	test('reports nothing for saved content with a popup and a carousel', async () => {
		document.body.innerHTML = [
			block(
				'<div data-bge=""><div><button command="show-modal"></button></div><picture><img></picture></div>',
			),
			block('<div data-bgi="carousel"></div>'),
		].join('');
		const { setup, calls } = recorder();

		const runtime = initBurgerEditorRuntime({
			carousel: { patterns: [{ name: 'p', label: 'P', module: setup }] },
		});
		runtime.init(document.body);
		await settled();

		expect(calls).toHaveLength(1);
		expect(document.querySelector('dialog')).not.toBeNull();
		expect(error).not.toHaveBeenCalled();
	});

	test('releases the root when the watch cannot start', () => {
		vi.spyOn(MutationObserver.prototype, 'observe').mockImplementation(() => {
			throw new Error('cannot watch');
		});

		expect(() => initBurgerEditorRuntime()).toThrow('cannot watch');
		expect(getRuntimes()).toStrictEqual([]);
	});
});

describe('destroy()', () => {
	test('runs the cleanups and releases the root when stopping the watch throws', () => {
		page('<div data-bgi="carousel"></div>');
		let cleaned = false;
		const runtime = withCarousels(() => () => {
			cleaned = true;
		});
		const disconnect = MutationObserver.prototype.disconnect;
		vi.spyOn(MutationObserver.prototype, 'disconnect').mockImplementation(function (
			this: MutationObserver,
		) {
			disconnect.call(this);
			throw new Error('cannot stop');
		});

		expect(() => runtime.destroy()).toThrow('cannot stop');
		expect(cleaned).toBe(true);
		expect(getRuntimes()).toStrictEqual([]);
	});
});

describe('a script that puts a removed structure back', () => {
	test('is not fought for ever', async () => {
		const item = page();
		initBurgerEditorRuntime();
		// Bounded, so that a runtime that fought it would not hang the test
		let putBack = 0;
		const keeper = new MutationObserver((records) => {
			for (const node of records.flatMap((record) => [...record.removedNodes])) {
				if (putBack < 20) {
					putBack++;
					item.append(node);
				}
			}
		});
		keeper.observe(item, { childList: true });
		const nested = element(block());

		item.append(nested);
		await settled();
		keeper.disconnect();

		expect(putBack).toBe(1);
		expect(nested.parentElement).toBe(item);
		expectReport(error.mock.calls.at(-1), 'put back', nested, item);
	});

	test('is not fought for ever when it adds the attribute back', async () => {
		const item = page('<div class="box"></div>');
		initBurgerEditorRuntime();
		const box = item.querySelector('.box')!;
		let putBack = 0;
		const keeper = new MutationObserver(() => {
			if (!Object.hasOwn(box.dataset, 'bgeGroup') && putBack < 20) {
				putBack++;
				box.dataset.bgeGroup = '';
			}
		});
		keeper.observe(box, { attributes: true });

		box.dataset.bgeGroup = '';
		await settled();
		keeper.disconnect();

		expect(putBack).toBe(1);
		expect(Object.hasOwn(box.dataset, 'bgeGroup')).toBe(true);
		expectReport(error.mock.calls.at(-1), 'put back', box, item);
	});

	test('is not fought for ever when it re-creates the structure', async () => {
		const item = page();
		initBurgerEditorRuntime();
		let created = 0;
		const keeper = new MutationObserver(() => {
			if (!item.querySelector('[data-bge-container]') && created < 5000) {
				created++;
				item.insertAdjacentHTML('beforeend', block());
			}
		});
		keeper.observe(item, { childList: true });

		item.insertAdjacentHTML('beforeend', block());
		await settled();
		keeper.disconnect();

		expect(created).toBeLessThan(5000);
		expect(item.childElementCount).toBe(1);
		expectReport(error.mock.calls.at(-1), 'keep being', item.firstElementChild!, item);

		// The guard is back to work in a later task
		item.replaceChildren();
		item.insertAdjacentHTML('beforeend', block());
		await settled();
		expect(item.childElementCount).toBe(0);
	});

	test('is not fought for ever when it calls init() each time', async () => {
		const item = page();
		const runtime = initBurgerEditorRuntime();
		let created = 0;
		const keeper = new MutationObserver(() => {
			if (!item.querySelector('[data-bge-container]') && created < 5000) {
				created++;
				item.insertAdjacentHTML('beforeend', block());
				runtime.init(item);
			}
		});
		keeper.observe(item, { childList: true });

		item.insertAdjacentHTML('beforeend', block());
		await settled();
		keeper.disconnect();

		expect(created).toBeLessThan(5000);
		expect(item.childElementCount).toBe(1);
	});

	test('keeps removing what a script inserts one by one with init()', () => {
		const item = page();
		const runtime = initBurgerEditorRuntime();

		for (let index = 0; index < 150; index++) {
			item.insertAdjacentHTML('beforeend', block());
			runtime.init(item);
		}

		expect(item.childElementCount).toBe(0);
	});

	test('removes the same element again when it comes back later', async () => {
		const item = page();
		initBurgerEditorRuntime();
		const nested = element(block());

		item.append(nested);
		await settled();
		item.append(nested);
		await settled();

		expect(nested.isConnected).toBe(false);
		expect(error).toHaveBeenCalledTimes(2);
	});
});

describe('while the document is loading', () => {
	test('starts watching at DOMContentLoaded', async () => {
		const readyState = vi.spyOn(document, 'readyState', 'get').mockReturnValue('loading');
		const item = page();
		initBurgerEditorRuntime();

		// The parser goes on adding what the page saved
		item.insertAdjacentHTML('beforeend', block('<p>Saved</p>'));
		await settled();
		readyState.mockReturnValue('interactive');
		document.dispatchEvent(new Event('DOMContentLoaded'));
		const saved = item.firstElementChild!;
		item.insertAdjacentHTML('beforeend', block('<p>Later</p>'));
		item.append(saved);
		await settled();

		expect(saved.isConnected).toBe(true);
		expect(item.childElementCount).toBe(1);
		expect(item.textContent).toBe('Saved');
		expect(error).toHaveBeenCalledTimes(1);
	});

	test('does not start watching when destroyed before DOMContentLoaded', async () => {
		vi.spyOn(document, 'readyState', 'get').mockReturnValue('loading');
		const item = page();
		initBurgerEditorRuntime().destroy();

		document.dispatchEvent(new Event('DOMContentLoaded'));
		item.insertAdjacentHTML('beforeend', block());
		await settled();

		expect(item.childElementCount).toBe(1);
	});
});

describe('a shadow root', () => {
	/**
	 * @returns a shadow root holding one block, and the item of the block
	 */
	function shadowPage() {
		const host = document.createElement('div');
		document.body.append(host);
		const shadow = host.attachShadow({ mode: 'open' });
		shadow.innerHTML = block();
		return { shadow, item: shadow.querySelector('[data-bge-item]')! };
	}

	test('is watched by the runtime that manages it', async () => {
		const { shadow, item } = shadowPage();
		initBurgerEditorRuntime({ root: shadow });

		item.insertAdjacentHTML('beforeend', block());
		await settled();

		expect(item.childElementCount).toBe(0);
		expect(error).toHaveBeenCalledTimes(1);
	});

	test('is left alone by the runtime of the document', async () => {
		const { item } = shadowPage();
		initBurgerEditorRuntime();

		item.insertAdjacentHTML('beforeend', block());
		await settled();

		expect(item.childElementCount).toBe(1);
		expect(error).not.toHaveBeenCalled();
	});
});
