import { afterEach, beforeAll, describe, expect, test } from 'vitest';

import { defineBgeWysiwygEditorElement, type BgeWysiwygEditorElement } from './index.js';

const FLAT = '<ul><li><p>一つ目</p></li><li><p>二つ目</p></li></ul>';
const NESTED = '<ul><li><p>一つ目</p><ul><li><p>二つ目</p></li></ul></li></ul>';
/** 末尾の空の段落は、リストで終わる文書にエディタが足すもの */
const TRAILING = '<p></p>';

beforeAll(() => {
	defineBgeWysiwygEditorElement({ experimental: { textOnlyMode: true } });
});

afterEach(() => {
	document.body.innerHTML = '';
});

/**
 * 指定した文字列の末尾にカーソルを置いた状態のエディタを返す
 * @param html
 * @param text
 */
function mount(html: string, text: string) {
	document.body.innerHTML = `<bge-wysiwyg-editor commands="bullet-list,ordered-list,list-indent,list-outdent">${html}</bge-wysiwyg-editor>`;
	const editor = document.querySelector('bge-wysiwyg-editor') as BgeWysiwygEditorElement;
	const wysiwyg = editor.querySelector('bge-wysiwyg')!;
	let end = -1;
	wysiwyg.editor.state.doc.descendants((node, pos) => {
		if (node.isText && node.text === text) {
			end = pos + node.nodeSize;
		}
	});
	expect(end, `「${text}」が見つかる`).toBeGreaterThan(0);
	wysiwyg.editor.commands.setTextSelection(end);
	const button = (name: string) =>
		editor.querySelector<HTMLButtonElement>(`[data-bge-toolbar-button="${name}"]`)!;
	return { editor, wysiwyg, button };
}

describe('字下げ・字上げボタン', () => {
	test('既定のコマンドに含まれ、操作名が付く', () => {
		document.body.innerHTML = '<bge-wysiwyg-editor><p>test</p></bge-wysiwyg-editor>';
		const labels = [...document.querySelectorAll('[data-bge-toolbar-button-host] span')]
			.map((span) => span.textContent)
			.filter((label) => label?.startsWith('リストの'));

		expect(labels).toEqual(['リストの字下げ', 'リストの字上げ']);
	});

	test('リストの外では両方とも無効', () => {
		const { button } = mount('<p>段落</p>', '段落');

		expect(button('list-indent').disabled).toBe(true);
		expect(button('list-outdent').disabled).toBe(true);
	});

	test('最上位の最初の項目では両方とも無効', () => {
		const { button } = mount(FLAT, '一つ目');

		expect(button('list-indent').disabled).toBe(true);
		expect(button('list-outdent').disabled).toBe(true);
	});

	test('2 つ目の項目では字下げだけ有効で、押すと入れ子になる', () => {
		const { wysiwyg, button } = mount(FLAT, '二つ目');

		expect(button('list-indent').disabled).toBe(false);
		expect(button('list-outdent').disabled).toBe(true);

		button('list-indent').click();

		expect(wysiwyg.editor.getHTML()).toBe(`${NESTED}${TRAILING}`);
		expect(button('list-outdent').disabled).toBe(false);
	});

	test('入れ子の項目では字上げが有効で、押すと元の階層に戻る', () => {
		const { wysiwyg, button } = mount(NESTED, '二つ目');

		expect(button('list-outdent').disabled).toBe(false);

		button('list-outdent').click();

		expect(wysiwyg.editor.getHTML()).toBe(`${FLAT}${TRAILING}`);
		expect(button('list-outdent').disabled).toBe(true);
	});

	test('番号付きリストでも字下げできる', () => {
		const { wysiwyg, button } = mount(
			'<ol><li><p>一つ目</p></li><li><p>二つ目</p></li></ol>',
			'二つ目',
		);

		button('list-indent').click();

		expect(wysiwyg.editor.getHTML()).toBe(
			`<ol><li><p>一つ目</p><ol><li><p>二つ目</p></li></ol></li></ol>${TRAILING}`,
		);
	});

	test('押下状態を持たないので、aria-pressed を付けない', () => {
		const { button } = mount(FLAT, '二つ目');

		expect(button('list-indent').hasAttribute('aria-pressed')).toBe(false);
		expect(button('list-outdent').hasAttribute('aria-pressed')).toBe(false);
		expect(button('bullet-list').hasAttribute('aria-pressed')).toBe(true);
	});

	test('デザインモード以外では無効になり、戻すと状態に応じて有効になる', () => {
		const { editor, button } = mount(FLAT, '二つ目');
		const modeSelector = editor.querySelector<HTMLSelectElement>(
			'[data-bge-mode-selector]',
		)!;

		modeSelector.value = 'html';
		modeSelector.dispatchEvent(new Event('change'));
		expect(button('list-indent').disabled).toBe(true);
		expect(button('list-outdent').disabled).toBe(true);

		modeSelector.value = 'text-only';
		modeSelector.dispatchEvent(new Event('change'));
		expect(button('list-indent').disabled).toBe(true);
		expect(button('list-outdent').disabled).toBe(true);
	});
});
