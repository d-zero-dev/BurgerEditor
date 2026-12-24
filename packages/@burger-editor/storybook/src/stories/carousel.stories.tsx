import type { Config } from '@burger-editor/core';
import type { CarouselPatternConfig } from '@burger-editor/runtime';
import type { Meta, StoryObj } from '@storybook/react-vite';

import { items } from '@burger-editor/blocks';
import { render } from '@burger-editor/core';
import { initBurgerEditorRuntime } from '@burger-editor/runtime';
import native from '@burger-editor/runtime/carousel/native';
import { useEffect, useRef, useState } from 'react';

import placeholderImage from '../assets/placeholder-image.svg?url';

import position from './carousel-position.js';

import '@burger-editor/css';

interface CarouselArgs {
	/**
	 * カルーセルのパターン。`position` は、独自のパターンのサンプル（`carousel-position.ts`）
	 */
	readonly pattern: 'native' | 'position';
	/**
	 * 表示枚数。ここで選べるパターンが編集させるのはこの項目だけ（ほかの全体設定は保存時に既定値になる）
	 */
	readonly slidesPerView: number;
	readonly slides: number;
	/**
	 * 画像を包む要素（image アイテムの「リンク」「ポップアップ」と同じ）
	 */
	readonly node: 'div' | 'a' | 'button';
	/**
	 * キャプションを入れるか
	 */
	readonly caption: boolean;
	/**
	 * 画像の alt を入れるか
	 */
	readonly alt: boolean;
	/**
	 * プロジェクトの CSS の例（`--bge-carousel-*` の変数など）。そのまま `<style>` に入れる
	 */
	readonly styles: string;
}

/**
 * 矢印とドットの変数を一通り上書きした例（`@burger-editor/css` の `docs/carousel.md`）
 */
const THEMED_STYLES = `
[data-bgi='carousel'] {
	--bge-carousel-button-color: #fff;
	--bge-carousel-button-background: #345;
	--bge-carousel-button-border: none;
	--bge-carousel-button-radius: 0.5rem;
	--bge-carousel-previous-icon: '←';
	--bge-carousel-next-icon: '→';
	--bge-carousel-marker-size: 1rem;
	--bge-carousel-marker-border-width: 2px;
	--bge-carousel-marker-border-color: #345;
	--bge-carousel-marker-current-background: #e55;
	--bge-carousel-marker-gap: 1rem;
}
`;

/**
 * 狭い画面で表示枚数を 1 枚に絞る例。ブラウザ幅を 767px 以下にして確かめる
 */
const MAX_PER_VIEW_STYLES = `
@media (max-width: 767px) {
	[data-bgi='carousel'] {
		--bge-carousel-max-per-view: 1;
	}
}
`;

/**
 * 余白を画面幅に応じて変える例（`@burger-editor/css` の `docs/carousel.md` のサンプル）
 */
const RESPONSIVE_GAP_STYLES = `
[data-bgi='carousel'] > :has(> [data-bge-list]) {
	--bge-carousel-gap: 0.5rem;
}

@media (min-width: 768px) {
	[data-bgi='carousel'] > :has(> [data-bge-list]) {
		--bge-carousel-gap: 2rem;

		row-gap: 1rem;
	}
}
`;

/**
 * 矢印をスライドの上に重ねる例（`@burger-editor/css` の `docs/carousel.md` のサンプル）
 */
const OVERLAY_BUTTONS_STYLES = `
[data-bgi='carousel'] {
	--bge-carousel-button-color: #000;
	--bge-carousel-button-background: rgb(255 255 255 / 80%);
}

@supports selector(::scroll-marker) {
	[data-bgi='carousel'] > [data-bge-pattern='native'] > [data-bge-list] {
		&::scroll-button(inline-start) {
			z-index: 1;
			grid-area: 1 / 1;
			margin-inline-start: 0.5rem;
		}

		&::scroll-button(inline-end) {
			z-index: 1;
			grid-area: 1 / 3;
			margin-inline-end: 0.5rem;
		}
	}
}
`;

/**
 * `position` のパターンが追加する要素のスタイル（`@burger-editor/runtime` の
 * `docs/carousel-patterns.md` のサンプル）
 */
const POSITION_STYLES = `
[data-bgi='carousel'] > [data-bge-pattern='position'] > .carousel-position {
	grid-area: markers;
	margin: 0;
	text-align: center;
}
`;

const PATTERNS: readonly CarouselPatternConfig[] = [
	{ name: 'native', label: 'ブラウザ標準', module: native, useProps: ['slidesPerView'] },
	{
		name: 'position',
		label: '現在位置を表示',
		module: position,
		useProps: ['slidesPerView'],
	},
];

const CONFIG: Config = {
	classList: [],
	googleMapsApiKey: null,
	sampleImagePath: '',
	sampleFilePath: '',
	stylesheets: [],
	itemOptions: { carousel: { patterns: PATTERNS } },
};

/**
 * 保存済みの carousel を、公開ページと同じく `@burger-editor/css` と
 * `@burger-editor/runtime`（`pattern` で選んだパターン）だけで表示する。`render()` はアイテムの `toItemData` を
 * 通らないので、先に保存と同じ `toItemData` で保存形（足りない値の補完、全配列の
 * 長さの揃え、`slideLabel` の導出）にしてから渡す。
 *
 * `toItemData` は名前の無いスライド（キャプションも `alt` も無い）と、リンク・ポップアップで
 * `alt` が空のスライドを拒む。編集画面が確定させない組み合わせなので、その組み合わせ
 * （Controls で `alt` を外して、リンク・ボタンにしたとき、またはキャプションも外したとき）は
 * カルーセルの代わりに、拒んだ理由を表示する
 * @param args
 */
function PublishedCarousel(args: CarouselArgs) {
	const ref = useRef<HTMLDivElement>(null);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		const container = ref.current;
		if (!container) {
			return;
		}
		let disposed = false;
		let destroy = () => {};
		const slides = Array.from({ length: args.slides }, (_, i) => i);
		const seed = items.carousel;
		const state = {
			pattern: args.pattern,
			slidesPerView: args.slidesPerView,
			// 画像の値は、スライドごとに画像ごとの配列（image アイテムと同じ並び）
			path: slides.map(() => [placeholderImage]),
			alt: slides.map((i) => [args.alt ? `スライド ${i + 1}` : '']),
			width: slides.map(() => [320]),
			height: slides.map(() => [240]),
			caption: slides.map((i) => (args.caption ? `キャプション ${i + 1}` : '')),
			node: slides.map(() => args.node),
			href: slides.map(() => (args.node === 'a' ? 'https://example.com/' : '')),
			command: slides.map(() => (args.node === 'button' ? 'show-modal' : null)),
		};
		// `toItemData` は同期的に throw することがあるので、then の中で呼んで拒否に揃える。
		// 受けるのは `toItemData` の拒否だけにして、描画や runtime の本物の不具合を
		// 「拒まれた入力」として表示しない（then の第 2 引数は、同じ then の第 1 引数の失敗を受けない）
		void Promise.resolve()
			.then(() => seed.toItemData!(state as never, CONFIG))
			.then(
				(data) =>
					render(
						{
							name: 'carousel',
							containerProps: { type: 'grid' },
							items: [[{ name: 'carousel', data }]],
						},
						{ items },
					).then((block) => {
						if (disposed) {
							return;
						}
						setError(null);
						container.replaceChildren(block);
						destroy = initBurgerEditorRuntime({
							root: container,
							carousel: { patterns: PATTERNS },
						}).destroy;
					}),
				(error_: unknown) => {
					if (disposed) {
						return;
					}
					container.replaceChildren();
					setError(error_ instanceof Error ? error_.message : String(error_));
				},
			);
		return () => {
			disposed = true;
			destroy();
			container.replaceChildren();
		};
	}, [args.pattern, args.slidesPerView, args.slides, args.node, args.caption, args.alt]);

	return (
		<>
			{args.styles ? <style>{args.styles}</style> : null}
			{error ? <p role="alert">{error}</p> : null}
			<div ref={ref} />
		</>
	);
}

const meta = {
	title: 'Public/Carousel',
	component: PublishedCarousel,
	parameters: {
		wrapper: 'none',
	},
	args: {
		pattern: 'native',
		slidesPerView: 1,
		slides: 5,
		node: 'div',
		caption: true,
		alt: true,
		styles: '',
	},
	argTypes: {
		pattern: {
			control: 'inline-radio',
			options: ['native', 'position'],
		},
		node: {
			control: 'inline-radio',
			options: ['div', 'a', 'button'],
		},
		slidesPerView: {
			control: { type: 'number', min: 1, step: 0.1 },
		},
		slides: {
			control: { type: 'number', min: 1 },
		},
	},
} satisfies Meta<typeof PublishedCarousel>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const ThreePerView: Story = {
	args: {
		slidesPerView: 3,
		slides: 7,
	},
};

/**
 * プロジェクトの CSS で `--bge-carousel-*` の変数を書いたとき。`::scroll-button()` /
 * `::scroll-marker` に対応したブラウザで、矢印とドットに適用される
 */
export const Themed: Story = {
	args: {
		styles: THEMED_STYLES,
	},
};

/**
 * 狭い画面では表示枚数の上限が 1 枚になる
 */
export const MaxPerViewOnNarrowScreen: Story = {
	args: {
		slidesPerView: 3,
		slides: 7,
		styles: MAX_PER_VIEW_STYLES,
	},
};

/**
 * 画面幅が 768px 以上のとき、スライドの間の余白と、操作用の要素との間の余白が広がる
 */
export const ResponsiveGap: Story = {
	args: {
		slidesPerView: 3,
		slides: 7,
		styles: RESPONSIVE_GAP_STYLES,
	},
};

/**
 * 矢印をスライドの上に重ねた配置。`::scroll-button()` に対応したブラウザで確認する
 */
export const OverlaidButtons: Story = {
	args: {
		styles: OVERLAY_BUTTONS_STYLES,
	},
};

/**
 * 独自のパターンが、表示中のスライドの番号を表示する。`native` ではないので、
 * CSS の矢印とドットは出ず、スクロールバーが残る
 */
export const CustomPattern: Story = {
	args: {
		pattern: 'position',
		slidesPerView: 3,
		slides: 7,
		styles: POSITION_STYLES,
	},
};
