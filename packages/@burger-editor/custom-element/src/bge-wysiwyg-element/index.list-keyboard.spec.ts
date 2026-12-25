import type { BgeWysiwygElement } from './index.js';

import { afterEach, beforeAll, describe, expect, test } from 'vitest';
import { userEvent } from 'vitest/browser';

import { defineBgeWysiwygElement } from './index.js';

const MOD_KEY = /Mac|iPhone|iPad/.test(navigator.platform) ? 'Meta' : 'Control';

/** user-event では `[` が特殊文字なので、キーとしての `[` は `[[` と書く */
const MOD_BRACKET_LEFT = `{${MOD_KEY}>}[[{/${MOD_KEY}}`;
const MOD_BRACKET_RIGHT = `{${MOD_KEY}>}]{/${MOD_KEY}}`;

/** 末尾の空の段落は、リストで終わる文書にエディタが足すもの */
const TRAILING = '<p></p>';

const FLAT_SOURCE = '<ul><li><p>一つ目</p></li><li><p>二つ目</p></li></ul>';
const FLAT = `${FLAT_SOURCE}${TRAILING}`;
const NESTED_SOURCE = '<ul><li><p>一つ目</p><ul><li><p>二つ目</p></li></ul></li></ul>';
const NESTED = `${NESTED_SOURCE}${TRAILING}`;
const MIXED_SOURCE =
	'<ul><li><p>一つ目</p><ul><li><p>二つ目</p></li></ul></li><li><p>三つ目</p></li></ul>';
/** リストの親が `listItem` でない（`li > blockquote > ul > li`） */
const IN_BLOCKQUOTE_SOURCE =
	'<ul><li><p>一つ目</p><blockquote><ul><li><p>二つ目</p></li></ul></blockquote></li></ul>';

beforeAll(() => {
	defineBgeWysiwygElement();
});

afterEach(() => {
	document.body.innerHTML = '';
});

/**
 * 文書の中で、指定した文字列だけからなるテキストの範囲を返す
 * @param element
 * @param text
 */
function findText(element: BgeWysiwygElement, text: string) {
	let range: { start: number; end: number } | undefined;
	element.editor.state.doc.descendants((node, pos) => {
		if (node.isText && node.text === text) {
			range = { start: pos, end: pos + node.nodeSize };
		}
	});
	expect(range, `「${text}」が見つかる`).toBeDefined();
	return range!;
}

/**
 * 前後にボタンを置いて要素を作り、指定した文字列の先頭または末尾にカーソルを置く
 * @param html
 * @param text
 * @param edge
 */
function mount(html: string, text: string, edge: 'start' | 'end' = 'end') {
	document.body.innerHTML = `<button type="button" id="before">前</button><bge-wysiwyg>${html}</bge-wysiwyg><button type="button" id="after">後</button>`;
	const element = document.querySelector('bge-wysiwyg') as BgeWysiwygElement;
	const range = findText(element, text);
	element.editor.commands.focus();
	element.editor.commands.setTextSelection(edge === 'start' ? range.start : range.end);
	return element;
}

/**
 * 2 つの文字列にまたがる選択にする
 * @param element
 * @param fromText
 * @param toText
 */
function select(element: BgeWysiwygElement, fromText: string, toText: string) {
	element.editor.commands.setTextSelection({
		from: findText(element, fromText).start + 1,
		to: findText(element, toText).end,
	});
}

/**
 * 編集面の keydown を記録し、エディタが処理済みにしたか（`defaultPrevented`）を見る。
 * 編集面はプレビューの iframe の中にあり、テストの `document` には届かないので、
 * 編集面の要素で受ける。ProseMirror が先に登録したリスナーの後に呼ばれる
 * @param element
 * @returns 記録
 */
function recordKeydown(element: BgeWysiwygElement) {
	const seen: { key: string; prevented: boolean }[] = [];
	element.editor.view.dom.addEventListener('keydown', (event) => {
		seen.push({ key: event.key, prevented: event.defaultPrevented });
	});
	return seen;
}

describe('リストの中の Tab / Shift+Tab', () => {
	test('Tab は本文を変えず、フォーカスをエディタの外へ移す', async () => {
		const element = mount(FLAT_SOURCE, '二つ目');
		const before = element.editor.getHTML();

		await userEvent.keyboard('{Tab}');

		expect(element.editor.getHTML()).toBe(before);
		expect(document.activeElement?.id).toBe('after');
	});

	test('Shift+Tab は本文を変えず、フォーカスをエディタの外へ移す', async () => {
		const element = mount(FLAT_SOURCE, '二つ目');
		const before = element.editor.getHTML();

		await userEvent.keyboard('{Shift>}{Tab}{/Shift}');

		expect(element.editor.getHTML()).toBe(before);
		expect(document.activeElement?.id).toBe('before');
	});

	test('入れ子の項目でも Shift+Tab は本文を変えない', async () => {
		const element = mount(NESTED_SOURCE, '二つ目');
		const before = element.editor.getHTML();

		await userEvent.keyboard('{Shift>}{Tab}{/Shift}');

		expect(element.editor.getHTML()).toBe(before);
		expect(document.activeElement?.id).toBe('before');
	});

	test('リストの直後の段落の先頭で Tab を押しても、リストに取り込まれない', async () => {
		const element = mount(`${FLAT_SOURCE}<p>段落</p>`, '段落', 'start');
		const before = element.editor.getHTML();

		await userEvent.keyboard('{Tab}');

		expect(element.editor.getHTML()).toBe(before);
		expect(document.activeElement?.id).toBe('after');
	});
});

describe('Mod-] / Mod-[', () => {
	test('Mod-] で字下げ、Mod-[ で字上げする', async () => {
		const element = mount(FLAT_SOURCE, '二つ目');

		await userEvent.keyboard(MOD_BRACKET_RIGHT);
		expect(element.editor.getHTML()).toBe(NESTED);

		await userEvent.keyboard(MOD_BRACKET_LEFT);
		expect(element.editor.getHTML()).toBe(FLAT);
	});

	test('最上位の項目で Mod-[ を押してもリストの外に出ない', async () => {
		const element = mount(FLAT_SOURCE, '二つ目');

		await userEvent.keyboard(MOD_BRACKET_LEFT);

		expect(element.editor.getHTML()).toBe(FLAT);
	});

	test('最初の項目では Mod-] を押しても本文が変わらない', async () => {
		const element = mount(FLAT_SOURCE, '一つ目');

		await userEvent.keyboard(MOD_BRACKET_RIGHT);

		expect(element.editor.getHTML()).toBe(FLAT);
	});

	test('リストの中では、字下げ・字上げできなくても処理済みにする', async () => {
		const element = mount(FLAT_SOURCE, '一つ目');
		const seen = recordKeydown(element);

		await userEvent.keyboard(MOD_BRACKET_LEFT);
		await userEvent.keyboard(MOD_BRACKET_RIGHT);

		expect(seen.filter(({ key }) => key === '[' || key === ']')).toEqual([
			{ key: '[', prevented: true },
			{ key: ']', prevented: true },
		]);
	});

	test('リストの外では処理済みにせず、ブラウザの操作に任せる', async () => {
		const element = mount('<p>段落</p>', '段落');
		const seen = recordKeydown(element);

		await userEvent.keyboard(MOD_BRACKET_LEFT);
		await userEvent.keyboard(MOD_BRACKET_RIGHT);

		expect(seen.filter(({ key }) => key === '[' || key === ']')).toEqual([
			{ key: '[', prevented: false },
			{ key: ']', prevented: false },
		]);
	});
});

describe('既定のまま残るリストのキー操作', () => {
	test('項目の末尾の Enter で項目が増える', async () => {
		const element = mount(FLAT_SOURCE, '二つ目');

		await userEvent.keyboard('{Enter}');

		expect(element.editor.getHTML()).toBe(
			`<ul><li><p>一つ目</p></li><li><p>二つ目</p></li><li><p></p></li></ul>${TRAILING}`,
		);
	});

	test('項目の先頭の Backspace で、その項目がリストの外の段落になる', async () => {
		const element = mount(FLAT_SOURCE, '二つ目', 'start');

		await userEvent.keyboard('{Backspace}');

		expect(element.editor.getHTML()).toBe(
			`<ul><li><p>一つ目</p></li></ul><p>二つ目</p>${TRAILING}`,
		);
	});
});

describe('字下げ・字上げのメソッド', () => {
	test('indentListItem() / outdentListItem() で字下げ・字上げする', () => {
		const element = mount(FLAT_SOURCE, '二つ目');

		element.indentListItem();
		expect(element.editor.getHTML()).toBe(NESTED);

		element.outdentListItem();
		expect(element.editor.getHTML()).toBe(FLAT);
	});

	test('番号付きリストでも字下げ・字上げできる', () => {
		const element = mount(
			'<ol><li><p>一つ目</p></li><li><p>二つ目</p></li></ol>',
			'二つ目',
		);

		element.indentListItem();
		expect(element.editor.getHTML()).toBe(
			`<ol><li><p>一つ目</p><ol><li><p>二つ目</p></li></ol></li></ol>${TRAILING}`,
		);

		element.outdentListItem();
		expect(element.editor.getHTML()).toBe(
			`<ol><li><p>一つ目</p></li><li><p>二つ目</p></li></ol>${TRAILING}`,
		);
	});

	test('最上位の項目では outdentListItem() が本文を変えない', () => {
		const element = mount(FLAT_SOURCE, '二つ目');

		element.outdentListItem();

		expect(element.editor.getHTML()).toBe(FLAT);
	});
});

describe('canIndentListItem()', () => {
	test('2 つ目以降の項目では true', () => {
		expect(mount(FLAT_SOURCE, '二つ目').canIndentListItem()).toBe(true);
	});

	test('最初の項目では false', () => {
		expect(mount(FLAT_SOURCE, '一つ目').canIndentListItem()).toBe(false);
	});

	test('リストの外では false', () => {
		expect(mount('<p>段落</p>', '段落').canIndentListItem()).toBe(false);
	});
});

describe('canOutdentListItem()', () => {
	test('最上位の項目では false', () => {
		expect(mount(FLAT_SOURCE, '二つ目').canOutdentListItem()).toBe(false);
	});

	test('入れ子の項目では true', () => {
		expect(mount(NESTED_SOURCE, '二つ目').canOutdentListItem()).toBe(true);
	});

	test('リストの外では false', () => {
		expect(mount('<p>段落</p>', '段落').canOutdentListItem()).toBe(false);
	});

	test('最上位の項目から入れ子の項目にまたがる選択では false', () => {
		const element = mount(MIXED_SOURCE, '二つ目');
		select(element, '一つ目', '二つ目');

		expect(element.canOutdentListItem()).toBe(false);
	});

	test('入れ子の項目から後続の最上位の項目にまたがる選択では false', () => {
		const element = mount(MIXED_SOURCE, '三つ目');
		select(element, '二つ目', '三つ目');

		expect(element.canOutdentListItem()).toBe(false);
	});

	test('リストの親が項目でない（引用の中の）リストの項目では false で、押しても本文が変わらない', () => {
		const element = mount(IN_BLOCKQUOTE_SOURCE, '二つ目');
		const before = element.editor.getHTML();

		expect(element.canOutdentListItem()).toBe(false);
		element.outdentListItem();

		expect(element.editor.getHTML()).toBe(before);
	});
});
