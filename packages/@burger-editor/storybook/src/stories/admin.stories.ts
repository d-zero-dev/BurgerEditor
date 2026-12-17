import type { Meta, StoryObj } from '@storybook/html-vite';

import { loadFixtures, requireBlock } from '../fixtures-loader.js';

import { adminStory } from './render.js';

const fixtures = loadFixtures();

/**
 * v3 の管理画面の編集領域（baserCMS の記事・固定ページの編集画面にある BurgerEditor）。
 * iframe の中のブロックにマウスを載せるとブロックメニュー、タイプをクリックすると編集ダイアログ、
 * 「ブロックを追加」で要素追加パネル、メニューの設定ボタンでブロック設定が開く。
 */
const meta: Meta = {
	title: '管理画面/編集領域',
};

export default meta;

/** コンテンツが空の状態。初期挿入ボタンだけが出る */
export const Empty: StoryObj = adminStory({ name: '空' });

/** 複数のブロックを並べた状態 */
export const Blocks: StoryObj = adminStory({
	name: '複数のブロック',
	content: [
		'title',
		'wysiwyg',
		'image2',
		'image-link-text2',
		'button',
		'table',
		'gallery',
		'youtube',
		'hr',
	]
		.map((name) => requireBlock(fixtures, name))
		.join('\n'),
});

/** 下書きに内容がある状態（本稿・下書きのタブと、相互のコピー）。他の story の下書きは空 */
export const WithDraft: StoryObj = adminStory({
	name: '下書きに内容あり',
	content: [requireBlock(fixtures, 'title'), requireBlock(fixtures, 'wysiwyg')].join(
		'\n',
	),
	draft: requireBlock(fixtures, 'wysiwyg2'),
});

/** 下書きを使わない編集画面（本稿・下書きのタブが無い）。ブロックにマウスを載せるとメニューが出る */
export const WithoutDraft: StoryObj = adminStory({
	name: '下書きなし',
	content: [requireBlock(fixtures, 'title'), requireBlock(fixtures, 'wysiwyg')].join(
		'\n',
	),
	draft: false,
});
