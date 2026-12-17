// scripts/import-fixtures.mjs が書き出したファイル。手で編集しない
import type { Meta, StoryObj } from '@storybook/html-vite';

import { blockStory } from '../stories/block-story.js';

const meta: Meta = { title: 'ブロック/画像+テキスト' };
export default meta;

type Story = StoryObj;

export const ImageText2: Story = blockStory('image-text2', '画像2列 (テキスト付)');
export const ImageText3: Story = blockStory('image-text3', '画像3列 (テキスト付)');
export const ImageText4: Story = blockStory('image-text4', '画像4列 (テキスト付)');
export const ImageText5: Story = blockStory('image-text5', '画像5列 (テキスト付)');
export const ImageLinkText2: Story = blockStory('image-link-text2', '画像2列 (リンク・テキスト付)');
export const ImageLinkText3: Story = blockStory('image-link-text3', '画像3列 (リンク・テキスト付)');
export const ImageLinkText4: Story = blockStory('image-link-text4', '画像4列 (リンク・テキスト付)');
export const ImageLinkText5: Story = blockStory('image-link-text5', '画像5列 (リンク・テキスト付)');
