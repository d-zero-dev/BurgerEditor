import type { StoryObj } from '@storybook/html-vite';

import { loadFixtures, requireBlock } from '../fixtures-loader.js';

import { adminStory } from './render.js';

/**
 * ブロック 1 つだけを入れた編集領域の story。
 * ブロックのタイプをクリックすると、そのタイプの編集ダイアログが開く。
 * @param blockName ブロック名（`Addon/block/` のディレクトリ名）
 * @param storyName 要素追加パネルでの名前
 */
export function blockStory(blockName: string, storyName: string): StoryObj {
	return adminStory({
		name: storyName,
		content: requireBlock(loadFixtures(), blockName),
	});
}
