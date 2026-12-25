import type { BgeWysiwygEditorElement } from './index.js';

import { afterEach, beforeAll, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';

import { defineBgeWysiwygEditorElement } from './index.js';

beforeAll(() => {
	globalThis.document.execCommand = vi.fn();
	defineBgeWysiwygEditorElement({ experimental: { textOnlyMode: true } });
});

afterEach(() => {
	document.body.innerHTML = '';
});

/**
 * 前にボタンを置いて要素を作り、そのボタンにフォーカスする
 */
function mount() {
	document.body.innerHTML =
		'<button type="button" id="before">前</button><bge-wysiwyg-editor commands="bold,italic"><p>test</p></bge-wysiwyg-editor>';
	const editor = document.querySelector('bge-wysiwyg-editor') as BgeWysiwygEditorElement;
	document.querySelector<HTMLButtonElement>('#before')!.focus();
	return {
		editor,
		select: editor.querySelector<HTMLSelectElement>('[data-bge-mode-selector]')!,
	};
}

test('書式ボタン群、モード切替、本文の順に Tab で止まる', async () => {
	const { editor, select } = mount();

	await userEvent.tab();
	expect(document.activeElement).toBe(
		editor.querySelector('[data-bge-toolbar-button="bold"]'),
	);
	await userEvent.tab();
	expect(document.activeElement).toBe(select);
	await userEvent.tab();
	expect(document.activeElement).toBe(editor.querySelector('bge-wysiwyg'));
});

test('本文から Shift+Tab を押すと、モード切替、最後にいた書式ボタンの順に戻る', async () => {
	const { editor, select } = mount();
	await userEvent.tab();
	await userEvent.keyboard('{ArrowRight}');
	await userEvent.tab();
	await userEvent.tab();

	await userEvent.tab({ shift: true });
	expect(document.activeElement).toBe(select);
	await userEvent.tab({ shift: true });
	expect(document.activeElement).toBe(
		editor.querySelector('[data-bge-toolbar-button="italic"]'),
	);
});

test('書式ボタンの矢印キーと End は、モード切替に移らない', async () => {
	const { editor } = mount();
	const italic = editor.querySelector('[data-bge-toolbar-button="italic"]');
	await userEvent.tab();

	await userEvent.keyboard('{ArrowRight}');
	await userEvent.keyboard('{ArrowRight}');
	expect(document.activeElement).toBe(italic);
	await userEvent.keyboard('{End}');
	expect(document.activeElement).toBe(italic);
});

test('モード切替の下矢印キーは select の標準の操作として働き、フォーカスを移さない', async () => {
	const { select } = mount();
	select.focus();

	await userEvent.keyboard('{ArrowDown}');

	expect(document.activeElement).toBe(select);
	// 閉じた select の下矢印キーは、macOS では候補一覧を開き、ほかでは次の値を選ぶ
	expect(select.matches(':open') || select.value === 'text-only').toBe(true);
});
