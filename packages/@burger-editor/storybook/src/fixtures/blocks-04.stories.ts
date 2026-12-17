// scripts/import-fixtures.mjs が書き出したファイル。手で編集しない
import type { Meta, StoryObj } from '@storybook/html-vite';

import { blockStory } from '../stories/block-story.js';

const meta: Meta = { title: 'ブロック/ボタン' };
export default meta;

type Story = StoryObj;

export const Button: Story = blockStory('button', 'ボタン');
export const Button2: Story = blockStory('button2', 'ボタン x2');
export const Button3: Story = blockStory('button3', 'ボタン x3');
export const DownloadFile: Story = blockStory('download-file', 'ファイル ダウンロード');
export const DownloadFile2: Story = blockStory('download-file2', 'ファイル ダウンロード x2');
export const DownloadFile3: Story = blockStory('download-file3', 'ファイル ダウンロード x3');
