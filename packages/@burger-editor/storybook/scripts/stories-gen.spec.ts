import { describe, expect, test } from 'vitest';

import { renderBlockStories, toExportName, toStoryName } from './stories-gen.mjs';

describe('toExportName', () => {
	test.each([
		['title', 'Title'],
		['image-link-text2', 'ImageLinkText2'],
		['text-float-image1', 'TextFloatImage1'],
	])('%s → %s', (name, expected) => {
		expect(toExportName(name)).toBe(expected);
	});

	test('識別子にできない名前は例外', () => {
		expect(() => toExportName('1abc')).toThrow(/cannot be an export name/);
	});
});

describe('toStoryName', () => {
	test.each([
		['大見出し', '大見出し'],
		['画像2列<small>リンク付</small>', '画像2列 (リンク付)'],
		['ファイル<br>ダウンロード x2', 'ファイル ダウンロード x2'],
		['埋め込みタグ<small>script / form</small>', '埋め込みタグ (script / form)'],
		['ファイル<br/>ダウンロード', 'ファイル ダウンロード'],
		['ファイル<br />ダウンロード', 'ファイル ダウンロード'],
		['A&amp;B &lt;x&gt; &quot;q&quot;&nbsp;z', 'A&B <x> "q" z'],
	])('%s', (label, expected) => {
		expect(toStoryName(label)).toBe(expected);
	});
});

describe('renderBlockStories', () => {
	const categories = [
		{ name: '見出し / テキスト', blocks: [{ name: 'title', label: '大見出し' }] },
		{
			name: '画像',
			blocks: [
				{ name: 'image1', label: '画像1列' },
				{ name: 'image-link1', label: "画像1列<small>リンク'付</small>" },
			],
		},
	];

	test('カテゴリごとに 1 ファイル。タイトルの / は ・ にする', () => {
		const files = renderBlockStories(categories);
		expect([...files.keys()]).toEqual(['blocks-01.stories.ts', 'blocks-02.stories.ts']);
		expect(files.get('blocks-01.stories.ts')).toContain(
			"const meta: Meta = { title: 'ブロック/見出し・テキスト' };",
		);
	});

	test('ブロックごとに export const を書く（引用符をエスケープする）', () => {
		const source = renderBlockStories(categories).get('blocks-02.stories.ts');
		expect(source).toContain(
			"export const Image1: Story = blockStory('image1', '画像1列');",
		);
		expect(source).toContain(
			String.raw`export const ImageLink1: Story = blockStory('image-link1', '画像1列 (リンク\'付)');`,
		);
	});

	test('ブロックの無いカテゴリは例外', () => {
		expect(() => renderBlockStories([{ name: '空', blocks: [] }])).toThrow(
			/category "空" has no blocks/,
		);
	});

	test('名前が重なれば例外', () => {
		expect(() =>
			renderBlockStories([
				{ name: 'a', blocks: [{ name: 'x-y', label: 'a' }] },
				{ name: 'b', blocks: [{ name: 'x-y', label: 'b' }] },
			]),
		).toThrow(/duplicated block name/);
	});
});
