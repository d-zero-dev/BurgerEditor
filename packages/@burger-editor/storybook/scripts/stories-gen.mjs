/**
 * ブロックごとの story のソースを作る。
 *
 * Storybook は story を静的に（`export const` の宣言から）見つけるので、ブロックの一覧から
 * 実行時に story を作ることはできない。ブロックの一覧（`category.json`）が変わるのは写し直したときなので、
 * そのとき story のソースも一緒に書き出す。
 * @module
 */

/**
 * @typedef {object} Category
 * @property {string} name カテゴリ名（要素追加パネルの見出し）
 * @property {ReadonlyArray<{ name: string; label: string }>} blocks カテゴリのブロック（名前とパネルのラベル）
 */

/**
 * `image-link-text2` → `ImageLinkText2`
 * @param {string} blockName
 * @returns {string}
 */
export function toExportName(blockName) {
	const name = blockName
		.split('-')
		.map((part) => part.charAt(0).toUpperCase() + part.slice(1))
		.join('');
	if (!/^[A-Z]\w*$/.test(name)) {
		throw new Error(`block name "${blockName}" cannot be an export name`);
	}
	return name;
}

/**
 * パネルのラベル（`画像1列<small>リンク付</small>`、`ファイル<br>ダウンロード`）を、story の名前にする
 * @param {string} label
 * @returns {string}
 */
export function toStoryName(label) {
	return label
		.replaceAll(/<br\s*\/?>/gi, ' ')
		.replaceAll(/<small>(.*?)<\/small>/g, ' ($1)')
		.replaceAll(/<[^>]+>/g, '')
		.replaceAll('&nbsp;', ' ')
		.replaceAll('&lt;', '<')
		.replaceAll('&gt;', '>')
		.replaceAll('&quot;', '"')
		.replaceAll('&#39;', "'")
		.replaceAll('&amp;', '&')
		.replaceAll(/\s+/g, ' ')
		.trim();
}

/**
 * @param {string} value
 * @returns {string}
 */
function quote(value) {
	return `'${value.replaceAll('\\', '\\\\').replaceAll("'", String.raw`\'`)}'`;
}

/**
 * カテゴリごとの story ファイルを作る。
 * @param {readonly Category[]} categories
 * @returns {Map<string, string>} ファイル名 → ソース
 */
export function renderBlockStories(categories) {
	/** @type {Map<string, string>} */
	const files = new Map();
	const used = new Set();

	for (const [index, category] of categories.entries()) {
		if (category.blocks.length === 0) {
			throw new Error(`category "${category.name}" has no blocks`);
		}
		const exports = category.blocks.map(({ name, label }) => {
			const exportName = toExportName(name);
			if (used.has(exportName)) {
				throw new Error(`duplicated block name: ${name}`);
			}
			used.add(exportName);
			return `export const ${exportName}: Story = blockStory(${quote(name)}, ${quote(toStoryName(label))});`;
		});
		// サイドバーの階層の区切りと紛らわしいので、カテゴリ名の `/` は `・` にする
		const title = `ブロック/${category.name.replaceAll(/\s*\/\s*/g, '・')}`;
		files.set(
			`blocks-${String(index + 1).padStart(2, '0')}.stories.ts`,
			[
				'// scripts/import-fixtures.mjs が書き出したファイル。手で編集しない',
				"import type { Meta, StoryObj } from '@storybook/html-vite';",
				'',
				"import { blockStory } from '../stories/block-story.js';",
				'',
				`const meta: Meta = { title: ${quote(title)} };`,
				'export default meta;',
				'',
				'type Story = StoryObj;',
				'',
				...exports,
				'',
			].join('\n'),
		);
	}
	return files;
}
