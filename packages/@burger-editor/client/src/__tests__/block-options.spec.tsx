import type { BurgerBlock } from '@burger-editor/core';

import { screen, fireEvent, cleanup } from '@testing-library/react';
import { test, expect, afterEach, vi } from 'vitest';

import { BlockOptions } from '../components/block-options.js';
import { createMockEngine } from '../testing/create-mock-engine.js';
import { renderWithEngine } from '../testing/render-with-engine.js';

// vitestはglobals無効のためtesting-libraryの自動cleanupが効かない。
// レンダー結果がテスト間でリークしないよう明示的に登録する
afterEach(cleanup);

/**
 * BlockOptionsの描画に必要な最小限のblockモック
 * @param changeFrameSemantics - 呼び出し検証用のspy
 */
function createMockBlock(changeFrameSemantics: ReturnType<typeof vi.fn>) {
	return {
		exportOptions: () => ({
			containerProps: {
				type: 'grid',
				columns: 2,
				frameSemantics: 'div',
				autoRepeat: 'fixed',
				justify: null,
				align: null,
				float: null,
				linkarea: false,
				immutable: false,
			},
			classList: [],
			id: null,
			style: {},
		}),
		changeFrameSemantics,
		items: [],
	} as unknown as BurgerBlock;
}

test('セマンティック要素の変更はselectのstateだけを更新しコンテンツDOMには即時適用しない', () => {
	const changeFrameSemantics = vi.fn();
	renderWithEngine(
		createMockEngine(),
		<BlockOptions block={createMockBlock(changeFrameSemantics)} />,
	);

	const select = screen.getByLabelText('セマンティック要素');
	expect(select.value).toBe('div');

	fireEvent.change(select, { target: { value: 'ul' } });

	// submit（applyBlockOptions）まで適用が遅延されるので、キャンセルで
	// 元に戻せる。ここで呼ばれると閉じても変更が残る退行
	expect(changeFrameSemantics).not.toHaveBeenCalled();
	expect(select.value).toBe('ul');
});

test('固定列数の基準列数スライダーにアクセシブルな名前がある', () => {
	renderWithEngine(createMockEngine(), <BlockOptions block={createMockBlock(vi.fn())} />);

	const slider = screen.getByRole('slider', { name: '基準列数' });
	expect(screen.getByLabelText('基準列数')).toBe(slider);
	expect(slider).toHaveAccessibleName('基準列数');
});

const REPEAT = '_grid_repeat-min-inline-size';

/**
 * 検出されるスタイルオプションのカテゴリを作る
 * @param id - カテゴリ名
 * @param keys - 値名
 * @param defaultKey - 既定値（省略時は先頭。null は既定値なし）
 */
function category(
	id: string,
	keys: readonly string[],
	defaultKey: string | null = keys[0] ?? null,
) {
	return [
		id,
		{
			id,
			name: id.replace(/^_[a-z]+_/, ''),
			properties: new Map(
				keys.map((key) => [
					key,
					{ value: `${key}-value`, priority: [], isDefault: key === defaultKey },
				]),
			),
		},
	] as const;
}

/**
 * コンテナタイプに応じたカテゴリを返す fake engine
 */
function createStyleEngine() {
	const limited: Record<string, ReturnType<typeof category>[]> = {
		grid: [category(REPEAT, ['medium', 'small', 'large'])],
		inline: [category('_inline_foo', ['bar'])],
	};
	return createMockEngine({
		getCustomProperties: (type = '') =>
			new Map([category('margin', ['normal', 'large']), ...(limited[type] ?? [])]),
	});
}

/**
 * 指定した状態のブロックのモック
 * @param containerProps - 上書きするコンテナ特性
 * @param style - 保存されているスタイルオプション
 */
function createStyledBlock(
	containerProps: Record<string, unknown>,
	style: Record<string, string> = {},
) {
	return {
		exportOptions: () => ({
			containerProps: {
				type: 'grid',
				columns: 1,
				frameSemantics: 'div',
				autoRepeat: 'auto-fit',
				justify: null,
				align: null,
				float: null,
				linkarea: false,
				immutable: false,
				...containerProps,
			},
			classList: [],
			id: null,
			style,
		}),
		changeFrameSemantics: () => {},
		items: [],
	} as unknown as BurgerBlock;
}

test('折り返し基準幅は自動調整の欄に 1 つだけ出て、スタイル拡張には重ねて出さない', () => {
	renderWithEngine(createStyleEngine(), <BlockOptions block={createStyledBlock({})} />);

	const select = screen.getByLabelText<HTMLSelectElement>('折り返し基準幅');
	expect(select.name).toBe(`bge-options-style-${REPEAT}`);
	expect(select.value).toBe('@@default');
	expect(screen.queryByLabelText('repeat-min-inline-size')).toBeNull();
});

test('固定列数では折り返し基準幅を出さず、自動調整にすると出す', () => {
	renderWithEngine(
		createStyleEngine(),
		<BlockOptions block={createStyledBlock({ autoRepeat: 'fixed' })} />,
	);

	expect(screen.queryByLabelText('折り返し基準幅')).toBeNull();

	fireEvent.change(screen.getByLabelText('列の自動調整'), {
		target: { value: 'auto-fill' },
	});

	expect(screen.getByLabelText('折り返し基準幅')).toBeInTheDocument();
});

test('保存されている折り返し基準幅を選んだ状態で開く', () => {
	renderWithEngine(
		createStyleEngine(),
		<BlockOptions block={createStyledBlock({}, { [REPEAT]: 'large' })} />,
	);

	expect(screen.getByLabelText<HTMLSelectElement>('折り返し基準幅').value).toBe('large');
});

test.each([
	['折り返し基準幅', REPEAT],
	['margin', 'margin'],
])('%s の保存値が選択肢に無ければ、未定義の選択肢として選んだままにする', (label, id) => {
	renderWithEngine(
		createStyleEngine(),
		<BlockOptions block={createStyledBlock({}, { [id]: 'retired' })} />,
	);

	const select = screen.getByLabelText<HTMLSelectElement>(label);
	expect(select.value).toBe('retired');
	expect(select.selectedOptions[0]?.textContent).toBe('retired（未定義）');
});

test('コンテナタイプを変えると、選んだタイプの選択肢を出す', () => {
	renderWithEngine(createStyleEngine(), <BlockOptions block={createStyledBlock({})} />);

	expect(screen.queryByLabelText('foo')).toBeNull();

	fireEvent.change(screen.getByLabelText('コンテナタイプ'), {
		target: { value: 'inline' },
	});

	expect(screen.getByLabelText('foo')).toBeInTheDocument();
	expect(screen.queryByLabelText('折り返し基準幅')).toBeNull();
});

test.each([
	['値を保存していなければ「指定なし」を選んで開く', {}, '@@default'],
	['保存されている値を選んで開く', { shadow: 'b' }, 'b'],
])('既定値の無い軸は、%s', (_, style, value) => {
	renderWithEngine(
		createMockEngine({
			getCustomProperties: () => new Map([category('shadow', ['a', 'b'], null)]),
		}),
		<BlockOptions block={createStyledBlock({}, style)} />,
	);

	const select = screen.getByLabelText<HTMLSelectElement>('shadow');
	expect(select.value).toBe(value);
	expect([...select.options].map((option) => [option.value, option.textContent])).toEqual(
		[
			['@@default', '指定なし'],
			['a', 'a (a-value)'],
			['b', 'b (b-value)'],
		],
	);
});

test('保存されている値が既定値でも、その値を選んで開く', () => {
	renderWithEngine(
		createStyleEngine(),
		<BlockOptions block={createStyledBlock({}, { [REPEAT]: 'medium' })} />,
	);

	const select = screen.getByLabelText<HTMLSelectElement>('折り返し基準幅');
	expect(select.value).toBe('medium');
	expect([...select.options].map((option) => option.value)).toEqual([
		'medium',
		'small',
		'large',
	]);
});

test.each([
	['列の自動調整', 'fixed', 'auto-fit', '折り返し基準幅'],
	['コンテナタイプ', 'inline', 'grid', '折り返し基準幅'],
])('%sを切り替えて戻しても、選んだ値は残る', (label, away, back, styleLabel) => {
	renderWithEngine(createStyleEngine(), <BlockOptions block={createStyledBlock({})} />);
	fireEvent.change(screen.getByLabelText(styleLabel), { target: { value: 'large' } });

	fireEvent.change(screen.getByLabelText(label), { target: { value: away } });
	fireEvent.change(screen.getByLabelText(label), { target: { value: back } });

	expect(screen.getByLabelText<HTMLSelectElement>(styleLabel).value).toBe('large');
});

test('コンテナタイプを切り替えて戻しても、選んだ配置は残る', () => {
	renderWithEngine(
		createStyleEngine(),
		<BlockOptions block={createStyledBlock({ type: 'inline', justify: 'start' })} />,
	);
	fireEvent.click(screen.getByRole('radio', { name: '右寄せ' }));
	fireEvent.click(screen.getByRole('radio', { name: '下寄せ' }));

	const type = screen.getByLabelText('コンテナタイプ');
	fireEvent.change(type, { target: { value: 'grid' } });
	fireEvent.change(type, { target: { value: 'inline' } });

	expect(screen.getByRole<HTMLInputElement>('radio', { name: '右寄せ' }).checked).toBe(
		true,
	);
	expect(screen.getByRole<HTMLInputElement>('radio', { name: '下寄せ' }).checked).toBe(
		true,
	);
});
