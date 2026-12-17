// scripts/import-fixtures.mjs が書き出したファイル。手で編集しない
import type { Meta, StoryObj } from '@storybook/html-vite';

import { blockStory } from '../stories/block-story.js';

const meta: Meta = { title: 'ブロック/見出し・テキスト・テキスト+画像' };
export default meta;

type Story = StoryObj;

export const Title: Story = blockStory('title', '大見出し');
export const Title2: Story = blockStory('title2', '中見出し');
export const Wysiwyg: Story = blockStory('wysiwyg', '1カラムテキスト');
export const Wysiwyg2: Story = blockStory('wysiwyg2', '2カラムテキスト');
export const TextFloatImage1: Story = blockStory('text-float-image1', '画像右寄せ (テキスト回り込み)');
export const TextFloatImage2: Story = blockStory('text-float-image2', '画像左寄せ (テキスト回り込み)');
export const TextImage1: Story = blockStory('text-image1', '画像右寄せ (テキスト回り込み無し)');
export const TextImage2: Story = blockStory('text-image2', '画像左寄せ (テキスト回り込み無し)');
