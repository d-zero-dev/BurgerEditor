// scripts/import-fixtures.mjs が書き出したファイル。手で編集しない
import type { Meta, StoryObj } from '@storybook/html-vite';

import { blockStory } from '../stories/block-story.js';

const meta: Meta = { title: 'ブロック/その他' };
export default meta;

type Story = StoryObj;

export const Table: Story = blockStory('table', '2カラムテーブル');
export const Gallery: Story = blockStory('gallery', 'ギャラリー');
export const TextGallery1: Story = blockStory('text-gallery1', 'ギャラリー (+テキスト(左))');
export const TextGallery2: Story = blockStory('text-gallery2', 'ギャラリー (+テキスト(右))');
export const GoogleMaps: Story = blockStory('google-maps', 'GoogleMaps');
export const Youtube: Story = blockStory('youtube', 'YouTube');
export const Embed: Story = blockStory('embed', '埋め込みタグ (script / form)');
export const Hr: Story = blockStory('hr', '区切り線');
