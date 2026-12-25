import type { Config } from '@burger-editor/core';

import { Item } from '@burger-editor/core';
import { afterEach, describe, expect, test } from 'vitest';

import generalCSS from '../../general.css';

import imageItemSeed, { imageDefinition } from './definition.js';

const testConfig: Config = {
	classList: [],
	googleMapsApiKey: null,
	sampleImagePath: '/img/sample.png',
	sampleFilePath: '/pdf/sample.pdf',
	stylesheets: [],
};

afterEach(() => {
	document.body.replaceChildren();
	document.head.querySelector('#image-style')?.remove();
});

/** 公開ページ: `@burger-editor/css` をレイヤーに入れずに読み込む */
function publicPageCSS() {
	return `${generalCSS}\n${imageDefinition.style}`;
}

/** エディタ: アイテムの CSS と general.css は一番下の `base` レイヤーに入る */
function editorCSS() {
	return `@layer base, components, ui; @layer base { ${generalCSS}\n${imageDefinition.style} }`;
}

/** サイトの CSS を `@burger-editor/css`（`layer(bge)`）より下位のレイヤーに置き、img の縦横比を指定する */
function siteLayerBelowCSS() {
	return `@layer site, bge; @layer site { img { aspect-ratio: 1; } } @layer bge { ${generalCSS}\n${imageDefinition.style} }`;
}

/**
 * テンプレートから image アイテムを作り、幅 600px のブロックに置く。
 * 画像を包む要素の属性だけをケースの値に差し替え、画像は読み込ませない（読み込み前のレイアウトを見るため）
 * @param wrapper - 画像を包む要素の `data-bge-scale-type`・`data-bge-aspect-ratio`・`style`
 * @param wrapper.scaleType
 * @param wrapper.aspectRatio
 * @param wrapper.style
 * @param css - 読み込む CSS
 */
function mount(
	wrapper: { scaleType: string; aspectRatio: string; style: string },
	css: string,
) {
	const style = document.createElement('style');
	style.id = 'image-style';
	style.textContent = css;
	document.head.append(style);

	const seeds = new Map([['image', imageItemSeed as never]]);
	const item = Item.create('image', seeds, testConfig);
	const el = item.el.querySelector<HTMLElement>('[data-bge-aspect-ratio]')!;
	el.dataset.bgeScaleType = wrapper.scaleType;
	el.dataset.bgeAspectRatio = wrapper.aspectRatio;
	el.setAttribute('style', wrapper.style);
	const img = item.el.querySelector('img')!;
	img.removeAttribute('src');
	img.setAttribute('width', '1200');
	img.setAttribute('height', '800');

	const block = document.createElement('div');
	block.dataset.bgeContainer = 'grid:1';
	block.style.inlineSize = '600px';
	block.innerHTML =
		'<div data-bge-container-frame><div data-bge-group><div data-bge-item></div></div></div>';
	block.querySelector('[data-bge-item]')!.append(item.el);
	document.body.append(block);
	return img;
}

/**
 * 読み込み前の img の大きさが、width / height 属性の比（3:2）になっているか
 * @param img
 */
function expectHintSize(img: HTMLImageElement) {
	const { width, height } = img.getBoundingClientRect();
	expect(width).toBeGreaterThan(0);
	expect(height).toBeCloseTo((width * 800) / 1200, 0);
}

const hintCases = [
	[
		'オリジナル（revert）',
		{
			scaleType: 'container',
			aspectRatio: 'revert',
			style: '--css-width: 100cqi; --object-fit: cover; --aspect-ratio: revert',
		},
	],
	// 4.0.0-alpha.58 より前の版は「オリジナル」を unset で保存していた
	[
		'旧データのオリジナル（unset）',
		{
			scaleType: 'container',
			aspectRatio: 'unset',
			style: '--css-width: 100cqi; --object-fit: cover; --aspect-ratio: unset',
		},
	],
	// 「元の大きさ」では style に --aspect-ratio が出ない
	[
		'元の大きさ（比を選んでいても style に出ない）',
		{ scaleType: 'original', aspectRatio: '16/9', style: '--css-width: 300px' },
	],
	// エージェントの書き込みは既存のデータに浅くマージするので、aspectRatio だけを
	// 書くと style は元のまま残る。表示を決めるのは style の --aspect-ratio
	[
		'属性だけ比で style がオリジナル（revert）',
		{
			scaleType: 'container',
			aspectRatio: '16/9',
			style: '--css-width: 100cqi; --object-fit: cover; --aspect-ratio: revert',
		},
	],
] as const;

const ratioCases = [
	[
		'コンテナに合わせて比を選んだとき',
		{
			scaleType: 'container',
			aspectRatio: '16/9',
			style: '--css-width: 100cqi; --object-fit: cover; --aspect-ratio: 16/9',
		},
	],
	// style だけを書いたエージェントの書き込みでは、属性はテンプレートの既定値のまま残る
	[
		'style だけが比で属性がオリジナル（revert）のとき',
		{
			scaleType: 'container',
			aspectRatio: 'revert',
			style: '--css-width: 100cqi; --object-fit: cover; --aspect-ratio: 16/9',
		},
	],
] as const;

describe('image の style.css（縦横比）', () => {
	test.each(hintCases)(
		'%s では、img の width / height 属性の縦横比が使われ、読み込み前も高さがある',
		(_, wrapper) => {
			const img = mount(wrapper, publicPageCSS());

			expect(getComputedStyle(img).aspectRatio).toBe('auto 1200 / 800');
			expectHintSize(img);
		},
	);

	test.each(hintCases)(
		'エディタ（base レイヤー）でも、%s では img の width / height 属性の縦横比が使われ、読み込み前も高さがある',
		(_, wrapper) => {
			const img = mount(wrapper, editorCSS());

			expect(getComputedStyle(img).aspectRatio).toBe('auto 1200 / 800');
			expectHintSize(img);
		},
	);

	test.each(ratioCases)('%s は、style の --aspect-ratio の比になる', (_, wrapper) => {
		const img = mount(wrapper, publicPageCSS());
		const { width, height } = img.getBoundingClientRect();

		expect(getComputedStyle(img).aspectRatio).toBe('16 / 9');
		expect(height).toBeCloseTo((width * 9) / 16, 0);
	});

	test('サイトの CSS を下位のレイヤーに置いて img の縦横比を指定すると、オリジナルではその値になる', () => {
		const img = mount(hintCases[0][1], siteLayerBelowCSS());

		expect(getComputedStyle(img).aspectRatio).toBe('1 / 1');
	});

	test('サイトの CSS を下位のレイヤーに置いても、比を選んだときは style の --aspect-ratio の比になる', () => {
		const img = mount(ratioCases[0][1], siteLayerBelowCSS());

		expect(getComputedStyle(img).aspectRatio).toBe('16 / 9');
	});
});
