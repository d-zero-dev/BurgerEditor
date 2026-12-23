import { expect, test } from 'vitest';

import { applyBlockOptions } from './apply-block-options.js';
import { BurgerBlock } from './block.js';

/**
 * `BurgerBlock.rebind` が受け付ける最小構造のブロック要素を組み立てる
 * @param frameSemantics - コンテナフレームのタグ名（div/ul/ol）
 */
async function createBlock(frameSemantics: 'div' | 'ul' | 'ol' = 'div') {
	const frameTag = frameSemantics;
	const groupTag = frameSemantics === 'div' ? 'div' : 'li';
	const el = document.createElement('div');
	el.dataset.bgeName = 'text';
	el.dataset.bgeContainer =
		frameSemantics === 'div' ? 'grid:2' : `grid:2:${frameSemantics}`;
	el.innerHTML = `
		<${frameTag} data-bge-container-frame>
			<${groupTag} data-bge-group>
				<div data-bge-item></div>
			</${groupTag}>
		</${frameTag}>
	`;
	return await BurgerBlock.rebind(el, (itemEl) => Promise.resolve(itemEl));
}

/**
 * ダイアログフォームの submit を模した FormData を合成する
 * @param entries - `bge-options-*` の name/value ペア
 */
function createFormData(entries: Record<string, string>) {
	const formData = new FormData();
	for (const [name, value] of Object.entries(entries)) {
		formData.append(name, value);
	}
	return formData;
}

test('frameSemanticsの変更をsubmitするとタグとdata-bge-container属性の両方に反映される', async () => {
	const block = await createBlock('div');

	applyBlockOptions(
		block,
		createFormData({
			'bge-options-container-type': 'grid',
			'bge-options-columns': '2',
			'bge-options-frame-semantics': 'ul',
		}),
	);

	const frame = block.el.querySelector('[data-bge-container-frame]');
	const group = block.el.querySelector('[data-bge-group]');
	expect(frame?.tagName).toBe('UL');
	expect(group?.tagName).toBe('LI');
	// 属性文字列にも反映されること（タグだけ変わって属性が旧値のまま
	// 乖離する退行の検出）
	expect(block.exportOptions().containerProps.frameSemantics).toBe('ul');
	expect(block.el.dataset.bgeContainer).toContain('ul');
});

test('frameSemanticsが現在値と同じ場合はフレーム要素を再構築しない', async () => {
	const block = await createBlock('ul');
	const frameBefore = block.el.querySelector('[data-bge-container-frame]');

	applyBlockOptions(
		block,
		createFormData({
			'bge-options-container-type': 'grid',
			'bge-options-columns': '2',
			'bge-options-frame-semantics': 'ul',
		}),
	);

	const frameAfter = block.el.querySelector('[data-bge-container-frame]');
	expect(frameAfter).toBe(frameBefore);
	expect(block.exportOptions().containerProps.frameSemantics).toBe('ul');
});

test('フォームにframeSemanticsフィールドが無い場合は現在値を維持する', async () => {
	const block = await createBlock('ol');

	applyBlockOptions(
		block,
		createFormData({
			'bge-options-container-type': 'grid',
			'bge-options-columns': '2',
		}),
	);

	const frame = block.el.querySelector('[data-bge-container-frame]');
	expect(frame?.tagName).toBe('OL');
	expect(block.exportOptions().containerProps.frameSemantics).toBe('ol');
});

test('不正なframeSemantics値は無視して現在値を維持する', async () => {
	const block = await createBlock('div');

	applyBlockOptions(
		block,
		createFormData({
			'bge-options-container-type': 'grid',
			'bge-options-columns': '2',
			'bge-options-frame-semantics': 'span',
		}),
	);

	const frame = block.el.querySelector('[data-bge-container-frame]');
	expect(frame?.tagName).toBe('DIV');
	expect(block.exportOptions().containerProps.frameSemantics).toBe('div');
});

/**
 * 1 グループ・1 アイテムのブロックを任意のコンテナ指定で組み立てる
 * @param container - `data-bge-container` の値
 * @param style - コンテナの `style` 属性の値
 */
async function createBlockWith(container: string, style?: string) {
	const el = document.createElement('div');
	el.dataset.bgeName = 'text';
	el.dataset.bgeContainer = container;
	if (style) {
		el.setAttribute('style', style);
	}
	el.innerHTML = `
		<div data-bge-container-frame>
			<div data-bge-group>
				<div data-bge-item></div>
			</div>
		</div>
	`;
	return await BurgerBlock.rebind(el, (itemEl) => Promise.resolve(itemEl));
}

/**
 * スタイルオプションの宣言 1 つ分の `style` 属性値
 * @param category - カテゴリ名
 * @param key - 値名
 */
function declaration(category: string, key: string) {
	return `--bge-options-${category}: var(--bge-options-${category}--${key});`;
}

const REPEAT = '_grid_repeat-min-inline-size';

test('列数などを変更できないグリッドは、フォームに無い列数を保持する', async () => {
	const block = await createBlockWith('grid:immutable:3');

	applyBlockOptions(block, createFormData({}));

	expect(block.el.dataset.bgeContainer).toBe('grid:immutable:3');
});

test('列数などを変更できないグリッドは、自動調整と折り返し基準幅を保持する', async () => {
	const block = await createBlockWith('grid:immutable:auto-fit:--large');

	applyBlockOptions(block, createFormData({}));

	expect(block.el.dataset.bgeContainer).toBe('grid:immutable:auto-fit');
	expect(block.exportOptions().style).toEqual({ [REPEAT]: 'large' });
});

test('フォームに配置の項目が無い不変の横並びは、横方向配置を保持する', async () => {
	const block = await createBlockWith('inline:immutable:start:nowrap');

	applyBlockOptions(block, createFormData({}));

	expect(block.el.dataset.bgeContainer).toBe('inline:immutable:start:nowrap');
});

test('グリッドから横並びに変えると、グリッドだけの値を書かない', async () => {
	const block = await createBlockWith(
		'grid:auto-fit',
		`${declaration(REPEAT, 'large')} ${declaration('_grid_subgrid-gap', 'small')} ${declaration('margin', 'large')}`,
	);

	applyBlockOptions(block, createFormData({ 'bge-options-container-type': 'inline' }));

	expect(block.el.dataset.bgeContainer).toBe('inline');
	expect(block.exportOptions().style).toEqual({ margin: 'large' });
});

test('横並びからグリッドに変えると、横並びだけの値を書かない', async () => {
	const block = await createBlockWith(
		'inline:center:align-end:wrap',
		declaration('_inline_foo', 'bar'),
	);

	applyBlockOptions(
		block,
		createFormData({
			'bge-options-container-type': 'grid',
			'bge-options-auto-repeat': 'fixed',
			'bge-options-columns': '2',
		}),
	);

	expect(block.el.dataset.bgeContainer).toBe('grid:2');
	expect(block.exportOptions().style).toEqual({});
});

test('固定列数にすると、折り返し基準幅を書かない', async () => {
	const block = await createBlockWith('grid:auto-fit', declaration(REPEAT, 'large'));

	applyBlockOptions(
		block,
		createFormData({
			'bge-options-container-type': 'grid',
			'bge-options-auto-repeat': 'fixed',
			'bge-options-columns': '3',
		}),
	);

	expect(block.el.dataset.bgeContainer).toBe('grid:3');
	expect(block.exportOptions().style).toEqual({});
});

test('フォームに無い軸の選択は保持し、フォームにある軸はフォームの値にする', async () => {
	const block = await createBlockWith(
		'grid:2',
		`${declaration('retired', 'old')} ${declaration('margin', 'large')}`,
	);

	applyBlockOptions(block, createFormData({ 'bge-options-style-margin': 'small' }));

	expect(block.exportOptions().style).toEqual({ retired: 'old', margin: 'small' });
});

test('既定値（@@default）を選んだ軸は style から消す', async () => {
	const block = await createBlockWith('grid:2', declaration('margin', 'large'));

	applyBlockOptions(block, createFormData({ 'bge-options-style-margin': '@@default' }));

	expect(block.exportOptions().style).toEqual({});
});

test('data-bge-container の語の折り返し基準幅を、style の宣言に書き換える', async () => {
	const block = await createBlockWith('grid:auto-fit:--x-large');

	applyBlockOptions(
		block,
		createFormData({
			'bge-options-container-type': 'grid',
			'bge-options-auto-repeat': 'auto-fit',
			[`bge-options-style-${REPEAT}`]: 'x-large',
		}),
	);

	expect(block.el.dataset.bgeContainer).toBe('grid:auto-fit');
	expect(block.exportOptions().style).toEqual({ [REPEAT]: 'x-large' });
});

test('横並びの配置は、フォームの値が現在値より優先する', async () => {
	const block = await createBlockWith('inline:start:align-start:nowrap');

	applyBlockOptions(
		block,
		createFormData({
			'bge-options-container-type': 'inline',
			'bge-options-justify': 'end',
			'bge-options-align': 'align-center',
		}),
	);

	expect(block.el.dataset.bgeContainer).toBe('inline:end:align-center:nowrap');
});

test.each([
	['フォームの値にする', { 'bge-options-float': 'end' }, 'float:end'],
	['フォームに無ければ保つ', {}, 'float:start'],
])('左右折り返しの向きは、%s', async (_, entries, expected) => {
	const block = await createBlockWith('float:start');

	applyBlockOptions(block, createFormData(entries));

	expect(block.el.dataset.bgeContainer).toBe(expected);
});

test('列の自動調整を auto-fill にすると、列数を書かない', async () => {
	const block = await createBlockWith('grid:3');

	applyBlockOptions(
		block,
		createFormData({
			'bge-options-container-type': 'grid',
			'bge-options-auto-repeat': 'auto-fill',
		}),
	);

	expect(block.el.dataset.bgeContainer).toBe('grid:auto-fill');
});
