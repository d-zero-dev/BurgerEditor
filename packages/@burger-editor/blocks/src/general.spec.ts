import { getCustomProperties } from '@burger-editor/core';
import { afterEach, describe, expect, test } from 'vitest';

import generalCSS from './general.css';

afterEach(() => {
	document.body.replaceChildren();
	document.head.querySelector('#general-style')?.remove();
});

/**
 * general.css を読み込み、グループ 2 つのブロックを置く
 * @param container - `data-bge-container` の値
 * @returns グループを並べる要素（`[data-bge-container-frame]`）
 */
function mount(container: string) {
	const style = document.createElement('style');
	style.id = 'general-style';
	style.textContent = generalCSS;
	document.head.append(style);

	const block = document.createElement('div');
	block.dataset.bgeContainer = container;
	block.innerHTML = [
		'<div data-bge-container-frame>',
		'<div data-bge-group><div data-bge-item><p>A</p></div></div>',
		'<div data-bge-group><div data-bge-item><p>B</p></div></div>',
		'</div>',
	].join('');
	document.body.append(block);

	return block.querySelector<HTMLElement>('[data-bge-container-frame]')!;
}

/**
 * 1 グループにアイテムを並べたグリッドブロックを置く。
 *
 * 親は子の個数を CSS で読めない。`sibling-count()` は自分の兄弟の数であり、
 * `children-count()`（`grid-row: span children-count()`。
 * https://github.com/w3c/csswg-drafts/issues/11068 ）は提案のままなので、
 * それが使えるまでは 2〜8 個を `:nth-child` で span し、9 個以上は subgrid を
 * やめてグループ内で縦に積む。
 * @param itemCount - グループ内のアイテム数
 * @returns グループ要素
 */
function mountGridGroup(itemCount: number) {
	const style = document.createElement('style');
	style.id = 'general-style';
	style.textContent = generalCSS;
	document.head.append(style);

	const items = Array.from(
		{ length: itemCount },
		(_, index) => `<div data-bge-item><p>${index + 1}</p></div>`,
	).join('');

	const block = document.createElement('div');
	block.dataset.bgeContainer = 'grid:1';
	block.innerHTML = [
		'<div data-bge-container-frame>',
		`<div data-bge-group>${items}</div>`,
		'</div>',
	].join('');
	document.body.append(block);

	return block.querySelector<HTMLElement>('[data-bge-group]')!;
}

/**
 * 複数グループのグリッドブロックを置く
 * @param counts - グループごとのアイテム数（並び順）
 * @returns `[data-bge-container-frame]`
 */
function mountGridColumns(counts: readonly number[]) {
	const style = document.createElement('style');
	style.id = 'general-style';
	style.textContent = generalCSS;
	document.head.append(style);

	const groups = counts
		.map((count) => {
			const items = Array.from(
				{ length: count },
				(_, index) => `<div data-bge-item><p>${index + 1}</p></div>`,
			).join('');
			return `<div data-bge-group>${items}</div>`;
		})
		.join('');

	const block = document.createElement('div');
	block.dataset.bgeContainer = 'grid:2';
	block.innerHTML = `<div data-bge-container-frame>${groups}</div>`;
	document.body.append(block);

	return block.querySelector<HTMLElement>('[data-bge-container-frame]')!;
}

/**
 * 各アイテムが重ならず縦に並んでいる
 * @param group - `[data-bge-group]`
 * @param itemCount - 期待するアイテム数
 */
function expectItemsStackedVertically(group: HTMLElement, itemCount: number) {
	const items = group.querySelectorAll<HTMLElement>('[data-bge-item]');
	expect(items).toHaveLength(itemCount);

	const rects = [...items].map((item) => {
		const rect = item.getBoundingClientRect();
		expect(rect.height).toBeGreaterThan(0);
		return rect;
	});
	for (const [index, rect] of rects.slice(1).entries()) {
		expect(rect.top).toBeGreaterThanOrEqual(rects[index]!.bottom - 1);
	}
}

describe('general.css（グリッドのグループ内アイテム）', () => {
	test('1 個のアイテムは subgrid のまま', () => {
		const group = mountGridGroup(1);
		const style = getComputedStyle(group);

		expect(style.display).toBe('grid');
		expect(style.gridTemplateRows.startsWith('subgrid')).toBe(true);
	});

	test('8 個のアイテムは subgrid のまま縦に並ぶ', () => {
		const group = mountGridGroup(8);
		const style = getComputedStyle(group);

		expect(style.display).toBe('grid');
		expect(style.gridTemplateRows.startsWith('subgrid')).toBe(true);
		expectItemsStackedVertically(group, 8);
	});

	test('9 個のアイテムは flex フォールバックで縦に並ぶ', () => {
		const group = mountGridGroup(9);
		const style = getComputedStyle(group);

		expect(style.display).toBe('flex');
		expect(style.flexDirection).toBe('column');
		expectItemsStackedVertically(group, 9);
	});

	test('10 個のアイテムも flex フォールバックで縦に並ぶ', () => {
		const group = mountGridGroup(10);
		const style = getComputedStyle(group);

		expect(style.display).toBe('flex');
		expect(style.flexDirection).toBe('column');
		expectItemsStackedVertically(group, 10);
	});

	test('9 個のグループは隣の列と subgrid を共有しない', () => {
		const frame = mountGridColumns([9, 2]);
		const groups = frame.querySelectorAll<HTMLElement>('[data-bge-group]');
		const stacked = getComputedStyle(groups[0]!);
		const aligned = getComputedStyle(groups[1]!);

		expect(stacked.display).toBe('flex');
		expect(aligned.display).toBe('grid');
		expect(aligned.gridTemplateRows.startsWith('subgrid')).toBe(true);
		expectItemsStackedVertically(groups[0]!, 9);
		expectItemsStackedVertically(groups[1]!, 2);
	});
});

describe('general.css（横並びの縦向配置）', () => {
	test.each([
		['align-start', 'start'],
		['align-center', 'center'],
		['align-end', 'end'],
		['align-stretch', 'stretch'],
		['align-baseline', 'baseline'],
		// 末尾でない位置（保存される形。`$=` と `*=` の 2 つのセレクタのうち後者）
		['align-baseline:wrap', 'baseline'],
	])('inline:%s のグループは align-items: %s で並ぶ', (option, alignItems) => {
		const frame = mount(`inline:${option}`);

		expect(getComputedStyle(frame).alignItems).toBe(alignItems);
	});

	test('縦向配置の指定が無ければ stretch', () => {
		const frame = mount('inline');

		expect(getComputedStyle(frame).alignItems).toBe('stretch');
	});
});

/**
 * general.css を（プロジェクトの CSS を続けて）読み込み、グリッドブロックを置く
 * @param container - `data-bge-container` の値
 * @param options - 追加する指定
 * @param options.style - コンテナの `style` 属性の値
 * @param options.projectCss - general.css の後に読み込む CSS
 * @returns 列の最小幅として使われる値（`[data-bge-container-frame]` の計算値）
 */
function mountWrapWidth(
	container: string,
	{ style, projectCss = '' }: { style?: string; projectCss?: string } = {},
) {
	const styleElement = document.createElement('style');
	styleElement.id = 'general-style';
	// エディタの読み込み順（組み込み → プロジェクト）をレイヤーで再現する
	styleElement.textContent = `@layer base, project; @layer base {${generalCSS}} @layer project {${projectCss}}`;
	document.head.append(styleElement);

	const block = document.createElement('div');
	block.dataset.bgeContainer = container;
	if (style) {
		block.setAttribute('style', style);
	}
	block.innerHTML =
		'<div data-bge-container-frame><div data-bge-group><div data-bge-item><p>A</p></div></div></div>';
	document.body.append(block);

	const frame = block.querySelector<HTMLElement>('[data-bge-container-frame]')!;
	return getComputedStyle(frame).getPropertyValue('--_repeat-min-inline-size').trim();
}

/**
 * 折り返し基準幅の選択を書いた `style` 属性値
 * @param preset - プリセット名
 */
function selected(preset: string) {
	return `--bge-options-_grid_repeat-min-inline-size: var(--bge-options-_grid_repeat-min-inline-size--${preset})`;
}

describe('general.css（グリッドの折り返し基準幅）', () => {
	test.each([
		['grid:auto-fit', '300px'],
		['grid:auto-fit:--small', '150px'],
		['grid:auto-fit:--medium', '300px'],
		['grid:auto-fill:--large', '500px'],
		['grid:auto-fit:--large:ul', '500px'],
	])('style の指定が無い %s は %s', (container, width) => {
		expect(mountWrapWidth(container)).toBe(width);
	});

	test('style で選んだプリセットが効く', () => {
		expect(mountWrapWidth('grid:auto-fit', { style: selected('large') })).toBe('500px');
	});

	test('プロジェクトは変数を宣言するだけでプリセットを足せる', () => {
		const width = mountWrapWidth('grid:auto-fit', {
			style: selected('x-large'),
			projectCss:
				'[data-bge-container] { --bge-options-_grid_repeat-min-inline-size--x-large: 800px; }',
		});

		expect(width).toBe('800px');
	});

	test('プロジェクトは既定のプリセットを変えられる', () => {
		const width = mountWrapWidth('grid:auto-fit', {
			projectCss:
				'[data-bge-container] { --bge-options-_grid_repeat-min-inline-size: var(--bge-options-_grid_repeat-min-inline-size--small); }',
		});

		expect(width).toBe('150px');
	});

	test('宣言されていないプリセットを参照するブロックは medium の幅にする', () => {
		expect(mountWrapWidth('grid:auto-fit', { style: selected('retired') })).toBe('300px');
	});

	test('data-bge-container の語に対応するプロジェクトのセレクタの対は効く', () => {
		const width = mountWrapWidth('grid:auto-fit:--x-large', {
			projectCss: `
				[data-bge-container] { --bge-repeat-min-inline-size--x-large: 800px; }
				:where([data-bge-container='grid'], [data-bge-container^='grid:']) {
					&:where([data-bge-container$=':--x-large'], [data-bge-container*=':--x-large:'])
						:where([data-bge-container-frame]) {
						--bge-repeat-min-inline-size: var(--bge-repeat-min-inline-size--x-large);
					}
				}
			`,
		});

		expect(width).toBe('800px');
	});

	test('data-bge-container の語は、style の選択より優先する', () => {
		expect(mountWrapWidth('grid:auto-fit:--small', { style: selected('large') })).toBe(
			'150px',
		);
	});

	test.each([
		['選んでいないブロックに効く', undefined, '200px'],
		['ダイアログで選んだブロックには効かない', selected('large'), '500px'],
	])('コンテナに直接指定した --bge-repeat-min-inline-size は、%s', (_, style, width) => {
		const projectCss = '[data-bge-container] { --bge-repeat-min-inline-size: 200px; }';

		expect(mountWrapWidth('grid:auto-fit', { style, projectCss })).toBe(width);
	});

	test.each(['grid:auto-fit', 'grid:auto-fill'])(
		'%s で宣言の無い変数を指定した --bge-repeat-min-inline-size は medium の幅にする',
		(container) => {
			const projectCss =
				'[data-bge-container] { --bge-repeat-min-inline-size: var(--undeclared); }';

			expect(mountWrapWidth(container, { projectCss })).toBe('300px');
		},
	);

	test('組み込みの既定のプリセットは medium', () => {
		mountWrapWidth('grid:auto-fit');

		const presets = getCustomProperties(document, 'grid').get(
			'_grid_repeat-min-inline-size',
		)!.properties;

		expect([...presets].filter(([, p]) => p.isDefault).map(([key]) => key)).toEqual([
			'medium',
		]);
	});

	test.each([
		['最小幅が収まる列を作る', '', 3],
		[
			'選んでいるプリセットを空値で隠すと 1 列になる',
			'--bge-options-_grid_repeat-min-inline-size--medium: ;',
			1,
		],
	])('列の自動調整は、%s', (_, declarations, columns) => {
		mountWrapWidth('grid:auto-fill', {
			projectCss: `[data-bge-container] { inline-size: 1000px; --bge-options-max-width: 1000px; --bge-options-gap: 0px; ${declarations} }`,
		});

		const frame = document.querySelector<HTMLElement>('[data-bge-container-frame]')!;
		expect(getComputedStyle(frame).gridTemplateColumns.split(' ')).toHaveLength(columns);
	});
});
