/**
 * baserCMS の管理画面テーマ（bc-admin-third）の CSS を、そのまま写すための補助。
 *
 * 管理画面のページは、リセット（bootstrap）・jQuery UI・テーマの CSS 全体を読み込み、編集領域は
 * `.bca-main`（`font-size: 1.4rem`）などの祖先の規則も受ける。使う規則だけに絞ると、祖先や継承の規則を
 * 取りこぼして見た目がずれるので、規則は削らない（インラインのソースマップだけ捨てる）。
 * @module
 */

import path from 'node:path';

/**
 * インラインのソースマップのコメントを捨てる（ビルド元の全 SCSS を base64 で抱えていて 1MB ある）
 * @param {string} css
 * @returns {string}
 */
export function stripSourceMap(css) {
	return css.replaceAll(/\/\*#\s*sourceMappingURL=[^*]*\*\/\s*/g, '');
}

/**
 * CSS が参照する `url()` を集める（`data:` と外部 URL は除き、`?`・`#` 以降も落とす）。
 * @param {string} css
 * @returns {string[]} 重複なし。CSS に現れる順
 */
export function collectCssUrls(css) {
	/** @type {Set<string>} */
	const urls = new Set();
	// コメント（jQuery UI のテーマの URL を含む）と、data: URI の中に `url()` を含む SVG がある（jQuery UI のテーマ）ので、先に data: URI ごと除く
	const withoutDataUri = css
		.replaceAll(/\/\*[\s\S]*?\*\//g, '')
		.replaceAll(/url\(\s*(["'])data:[\s\S]*?\1\s*\)/g, '')
		.replaceAll(/url\(\s*data:[^)]*\)/g, '');
	// 引用符つき・なし（空白を含められるのは引用符つきだけ）を別々に読み、`\s*` と中身が重ならないようにする
	for (const match of withoutDataUri.matchAll(
		/url\(\s*(?:"([^"]+)"|'([^']+)'|([^\s"')]+))\s*\)/g,
	)) {
		const url = match[1] ?? match[2] ?? match[3] ?? '';
		const file = url.replace(/[#?].*$/, '');
		// `url(#id)`（SVG のフラグメント）は、ファイルを指さない
		if (file !== '' && !url.startsWith('data:') && !/^(?:https?:)?\/\//.test(url)) {
			urls.add(file);
		}
	}
	return [...urls];
}

/**
 * CSS が参照するファイルの、テーマのルートからのパス。ルートの外を指す参照は拒否する
 * @param {string} cssFile 参照している CSS のテーマのルートからのパス
 * @param {string} url CSS の `url()` の値
 * @returns {string}
 */
export function themeFile(cssFile, url) {
	const file = path.posix.join(path.posix.dirname(cssFile), url);
	if (file.startsWith('..') || path.posix.isAbsolute(file)) {
		throw new Error(`${cssFile}: url(${url}) points outside the theme directory`);
	}
	return file;
}
