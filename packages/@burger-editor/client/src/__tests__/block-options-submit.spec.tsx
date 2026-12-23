/**
 * ダイアログを開いて決定するまでを、本物のブロックとスタイルシートで確かめる。
 * 描画（client）と書き戻し（core）の間で値が落ちないことは、どちらか片方の
 * テストでは分からない
 */
import { applyBlockOptions, BurgerBlock, getCustomProperties } from '@burger-editor/core';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, expect, test } from 'vitest';

import { BlockOptions } from '../components/block-options.js';
import { createMockEngine } from '../testing/create-mock-engine.js';
import { renderWithEngine } from '../testing/render-with-engine.js';

const REPEAT = '_grid_repeat-min-inline-size';

const styleSheet = document.createElement('style');
styleSheet.textContent = `
	[data-bge-container] {
		--bge-options-${REPEAT}--small: 150px;
		--bge-options-${REPEAT}--medium: 300px;
		--bge-options-${REPEAT}: var(--bge-options-${REPEAT}--medium);
		--bge-options-margin--normal: 3rem;
		--bge-options-margin--large: 8rem;
		--bge-options-margin: var(--bge-options-margin--normal);
		--bge-options-shadow--subtle: 0 1px 3px;
	}
`;

beforeEach(() => {
	document.head.append(styleSheet);
});

afterEach(() => {
	cleanup();
	styleSheet.remove();
});

/**
 * ダイアログを開き、何も変えずに決定する
 * @param container - `data-bge-container` の値
 * @param style - 保存されているスタイルオプション（カテゴリと値名）
 * @returns 決定した後のブロック
 */
async function submitUntouched(container: string, style: Record<string, string> = {}) {
	const el = document.createElement('div');
	el.dataset.bgeName = 'text';
	el.dataset.bgeContainer = container;
	for (const [category, key] of Object.entries(style)) {
		el.style.setProperty(
			`--bge-options-${category}`,
			`var(--bge-options-${category}--${key})`,
		);
	}
	el.innerHTML =
		'<div data-bge-container-frame><div data-bge-group><div data-bge-item></div></div></div>';
	const block = await BurgerBlock.rebind(el, (itemEl) => Promise.resolve(itemEl));

	const rendered = renderWithEngine(
		createMockEngine({
			getCustomProperties: (type) => getCustomProperties(document, type),
		}),
		<form>
			<BlockOptions block={block} />
		</form>,
	);
	applyBlockOptions(block, new FormData(rendered.container.querySelector('form')!));

	return {
		container: block.el.dataset.bgeContainer,
		style: block.exportOptions().style,
	};
}

test.each(['medium', 'small'])(
	'data-bge-container の %s の語は、決定すると style の宣言になる',
	async (preset) => {
		await expect(submitUntouched(`grid:auto-fit:--${preset}`)).resolves.toEqual({
			container: 'grid:auto-fit',
			style: { [REPEAT]: preset },
		});
	},
);

test.each([
	['値を持たない', 'grid:auto-fit', {}],
	['既定値を宣言している', 'grid:auto-fit', { margin: 'normal', [REPEAT]: 'medium' }],
	['未定義の値を持つ', 'grid:auto-fill', { shadow: 'retired', [REPEAT]: 'retired' }],
	['固定列数の', 'grid:3', { margin: 'large' }],
	['横並びの', 'inline:end:align-center:nowrap', {}],
])('%sブロックは、決定しても変わらない', async (_, container, style) => {
	await expect(submitUntouched(container, style)).resolves.toEqual({ container, style });
});
