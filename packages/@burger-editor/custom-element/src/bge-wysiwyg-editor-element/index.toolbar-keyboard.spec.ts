import type { BgeWysiwygEditorElement } from './index.js';

import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import { defineBgeWysiwygEditorElement } from './index.js';

beforeAll(() => {
	globalThis.document.execCommand = vi.fn();
	defineBgeWysiwygEditorElement({ experimental: { textOnlyMode: false } });
});

afterEach(() => {
	document.body.innerHTML = '';
});

/**
 * 前にボタンを置いて要素を作り、そのボタンにフォーカスする。
 * 本文が段落だけなので、list-indent と list-outdent は disabled になる
 */
function mount() {
	document.body.innerHTML =
		'<button type="button" id="before">前</button><bge-wysiwyg-editor commands="bold,italic,list-indent,list-outdent"><p>test</p></bge-wysiwyg-editor>';
	const editor = document.querySelector('bge-wysiwyg-editor') as BgeWysiwygEditorElement;
	document.querySelector<HTMLButtonElement>('#before')!.focus();
	return editor;
}

/**
 * ツールバーのボタン
 * @param name
 */
function button(name: string) {
	return document.querySelector<HTMLButtonElement>(
		`[data-bge-toolbar-button="${name}"]`,
	)!;
}

/** 本文（編集面も HTML モードの入力欄も、この要素の shadow root の中にある） */
function body() {
	return document.querySelector('bge-wysiwyg');
}

/**
 * HTML モードへ切り替える。ボタンをフォーカスすると、ツールバーがそのボタンを
 * 「最後のフォーカス」として覚えるので、ボタンを操作せずにコマンドだけを送る
 * @param editor
 */
function switchToHtmlMode(editor: BgeWysiwygEditorElement) {
	editor.dispatchEvent(new CommandEvent('command', { command: '--wysiwyg-html-mode' }));
	expect(editor.mode).toBe('html');
}

describe('ツールバーのキーボード操作', () => {
	test('支援技術に「書式」という名前のツールバーとして伝わる', () => {
		const toolbar = mount().querySelector('[data-bge-toolbar]')!;

		expect(page.getByRole('toolbar', { name: '書式' }).element()).toBe(toolbar);
	});

	test('Tab 1 回でツールバーに入り、次の Tab で本文に移る', async () => {
		mount();

		await userEvent.tab();
		expect(document.activeElement).toBe(button('bold'));

		await userEvent.tab();
		expect(document.activeElement).toBe(body());
	});

	test('Shift+Tab で戻ると、最後にフォーカスしていたボタンに戻る', async () => {
		mount();
		await userEvent.tab();
		await userEvent.keyboard('{ArrowRight}');
		await userEvent.tab();
		expect(document.activeElement).toBe(body());

		await userEvent.tab({ shift: true });

		expect(document.activeElement).toBe(button('italic'));
	});

	test('矢印キーは disabled のボタンを飛ばし、グループをまたいで HTML Mode に届く', async () => {
		mount();
		await userEvent.tab();

		await userEvent.keyboard('{ArrowRight}');
		expect(document.activeElement).toBe(button('italic'));
		await userEvent.keyboard('{ArrowRight}');
		expect(document.activeElement).toBe(button('html-mode'));
		await userEvent.keyboard('{ArrowLeft}');
		expect(document.activeElement).toBe(button('italic'));
	});

	test('Home と End で両端へ移り、端では回り込まず、上下の矢印キーでは移動しない', async () => {
		mount();
		await userEvent.tab();

		await userEvent.keyboard('{End}');
		expect(document.activeElement).toBe(button('html-mode'));
		await userEvent.keyboard('{ArrowRight}');
		expect(document.activeElement).toBe(button('html-mode'));

		await userEvent.keyboard('{Home}');
		expect(document.activeElement).toBe(button('bold'));
		await userEvent.keyboard('{ArrowLeft}');
		expect(document.activeElement).toBe(button('bold'));
		await userEvent.keyboard('{ArrowDown}');
		expect(document.activeElement).toBe(button('bold'));
		await userEvent.keyboard('{ArrowUp}');
		expect(document.activeElement).toBe(button('bold'));
	});

	test('HTML モードで書式ボタンが disabled でも、Tab で HTML Mode に入れる', async () => {
		const editor = mount();
		switchToHtmlMode(editor);

		await userEvent.tab();
		expect(document.activeElement).toBe(button('html-mode'));
		await userEvent.tab();
		expect(document.activeElement).toBe(body());
	});

	test('覚えていたボタンが disabled になった後も、Tab でツールバーに入れる', async () => {
		const editor = mount();
		await userEvent.tab();
		await userEvent.keyboard('{ArrowRight}');
		document.querySelector<HTMLButtonElement>('#before')!.focus();
		switchToHtmlMode(editor);

		await userEvent.tab();

		expect(document.activeElement).toBe(button('html-mode'));
	});
});
