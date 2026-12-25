import type { CarouselPatternConfig, Config, ItemSeed } from '@burger-editor/core';
import type { Meta, StoryObj } from '@storybook/react-vite';

import { items } from '@burger-editor/blocks/editor';
import { EngineProvider } from '@burger-editor/client/ui';
import { Item } from '@burger-editor/core';
import { useState } from 'react';

import { createMockEngine } from '../mocks/create-mock-engine.js';

interface CarouselEditorArgs {
	/**
	 * `itemOptions.carousel.patterns`。エディタはこの順に選択肢を出す
	 */
	readonly patterns: readonly CarouselPatternConfig[];
	/**
	 * 保存 HTML のパターン名。設定に無い名前は「（未登録）」の選択肢と警告になる
	 */
	readonly pattern: string;
}

/**
 * `@burger-editor/blocks/editor` のカルーセル（定義と React のエディタ）。
 * `createItem()` の戻り値はスプレッドできないので、型ガードで絞る
 * @param seed - `items.carousel`
 */
function hasEditor(
	seed: ItemSeed | undefined,
): seed is ItemSeed & Required<Pick<ItemSeed, 'Editor'>> {
	return seed?.Editor !== undefined;
}

const carousel = items.carousel;
if (!hasEditor(carousel)) {
	throw new Error('@burger-editor/blocks/editor has no carousel editor');
}
const seed = carousel;
const { Editor } = seed;

const CONFIG: Config = {
	classList: [],
	googleMapsApiKey: null,
	sampleImagePath: '',
	sampleFilePath: '',
	stylesheets: [],
};

/**
 * 設定とパターン名を与えて、カルーセルのエディタ（全体設定の欄）を描画する
 * @param root0
 * @param root0.patterns
 * @param root0.pattern
 */
function CarouselEditorStory({ patterns, pattern }: CarouselEditorArgs) {
	const config: Config = { ...CONFIG, itemOptions: { carousel: { patterns } } };
	const [engine] = useState(() => createMockEngine({ config }));
	const [state, setState] = useState(() => {
		const item = Item.create('carousel', new Map([['carousel', seed]]), config);
		const data = { ...item.export(), pattern };
		return seed.toEditorState ? seed.toEditorState(data, config) : data;
	});
	return (
		<EngineProvider engine={engine}>
			<Editor state={state} setState={setState} item={{} as never} />
		</EngineProvider>
	);
}

const meta = {
	title: 'Blocks/Items/CarouselEditor',
	component: CarouselEditorStory,
} satisfies Meta<typeof CarouselEditorStory>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * 組み込みの `native` だけ。表示枚数だけを出す
 */
export const Native: Story = {
	args: { patterns: ['native'], pattern: 'native' },
};

/**
 * すべての全体設定を `useProps` に持つパターン
 */
export const AllProps: Story = {
	args: {
		patterns: [
			{
				name: 'all',
				label: 'すべての設定',
				useProps: [
					'autoplay',
					'loop',
					'slidesPerView',
					'slidesPerMove',
					'accessibleName',
				],
			},
			'native',
		],
		pattern: 'all',
	},
};

/**
 * 設定に無いパターン名で保存されたカルーセル
 */
export const Unregistered: Story = {
	args: { patterns: ['native'], pattern: 'gone' },
};
