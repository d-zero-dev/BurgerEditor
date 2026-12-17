// scripts/import-fixtures.mjs が書き出したファイル。手で編集しない
import type { Meta, StoryObj } from '@storybook/html-vite';

import { blockStory } from '../stories/block-story.js';

const meta: Meta = { title: 'ブロック/画像' };
export default meta;

type Story = StoryObj;

export const Image1: Story = blockStory('image1', '画像1列');
export const Image2: Story = blockStory('image2', '画像2列');
export const Image3: Story = blockStory('image3', '画像3列');
export const Image4: Story = blockStory('image4', '画像4列');
export const Image5: Story = blockStory('image5', '画像5列');
export const TrimmedImage2: Story = blockStory('trimmed-image2', 'トリミング画像2列');
export const TrimmedImage3: Story = blockStory('trimmed-image3', 'トリミング画像3列');
export const TrimmedImage4: Story = blockStory('trimmed-image4', 'トリミング画像4列');
export const TrimmedImage5: Story = blockStory('trimmed-image5', 'トリミング画像5列');
export const ImageLink1: Story = blockStory('image-link1', '画像1列 (リンク付)');
export const ImageLink2: Story = blockStory('image-link2', '画像2列 (リンク付)');
export const ImageLink3: Story = blockStory('image-link3', '画像3列 (リンク付)');
export const ImageLink4: Story = blockStory('image-link4', '画像4列 (リンク付)');
export const ImageLink5: Story = blockStory('image-link5', '画像5列 (リンク付)');
export const TrimmedImageLink2: Story = blockStory('trimmed-image-link2', 'トリミング画像2列 (リンク付)');
export const TrimmedImageLink3: Story = blockStory('trimmed-image-link3', 'トリミング画像3列 (リンク付)');
export const TrimmedImageLink4: Story = blockStory('trimmed-image-link4', 'トリミング画像4列 (リンク付)');
export const TrimmedImageLink5: Story = blockStory('trimmed-image-link5', 'トリミング画像5列 (リンク付)');
