/**
 * baserCMS の管理画面テーマ（bc-admin-third）の CSS から、BurgerEditor の編集 UI が使う規則だけを抜き出す。
 *
 * テーマの CSS は管理画面全体のもの（1MB を超える）で、BurgerEditor のダイアログやフォームが使うのは
 * `bca-*` のクラス（チェックボックス・テキストボックス・セレクトなど）と jQuery UI のクラスだけ。
 * どのクラスを使うかは、変換済みの HTML から集めて決める（手で列挙しない）。
 * @module
 */

import path from 'node:path';

import { parse } from 'postcss';

/**
 * 管理画面のページ全体に効く、クラスを持たない要素のセレクタ。
 * ダイアログやフォームが祖先から継承する文字・余白・箱のモデルを揃えるために残す。
 */
const BASE_SELECTOR =
	/^(?:html|body|:root|[*abp]|\*::?(?:before|after)|abbr|button|code|dd|dl|dt|fieldset|figure|h[1-6]|hr|img|input|label|legend|li|ol|optgroup|option|pre|select|small|strong|sub|sup|table|tbody|td|textarea|th|thead|tr|ul)(?:[:[][^\s,]*)?$/;

/**
 * HTML から `bca-*` のクラスを集める。
 * @param {string[]} htmlList
 * @returns {Set<string>}
 */
export function collectAdminClasses(htmlList) {
	/** @type {Set<string>} */
	const classes = new Set();
	for (const html of htmlList) {
		for (const match of html.matchAll(/\bbca-[\w-]+/g)) {
			classes.add(match[0]);
		}
	}
	return classes;
}

/**
 * @param {string} selector カンマで区切られた 1 つ
 * @param {Set<string>} usedClasses
 * @returns {boolean}
 */
function keepsSelector(selector, usedClasses) {
	const trimmed = selector.trim();
	if (BASE_SELECTOR.test(trimmed)) {
		return true;
	}
	// クラスも id も持たないセレクタ（`body *`・`[hidden]`・`table th` など）は、どの要素に効くか分からないので残す。
	// `body * { box-sizing: border-box }` を落とすと、ダイアログやタブの寸法が本物とずれる
	if (!/[#.]/.test(trimmed.replaceAll(/\[[^\]]*\]/g, ''))) {
		return true;
	}
	for (const match of trimmed.matchAll(/\.([\w-]+)/g)) {
		const className = match[1] ?? '';
		if (className.startsWith('ui-') || usedClasses.has(className)) {
			return true;
		}
	}
	return false;
}

/**
 * @typedef {object} FilterResult
 * @property {string} css 抜き出した CSS
 * @property {string[]} urls 抜き出した CSS が参照する `url()`（`collectCssUrls` と同じ）
 */

/**
 * 管理画面テーマの CSS から、使う規則だけを残す。
 * - セレクタ（カンマ区切り）のどれかが、使うクラスか、`ui-*`か、クラスを持たない基本の要素のセレクタなら残す
 * - 残す規則のセレクタのうち、条件に合わないものは落とさない（規則は 1 つの単位として残す）
 * - `@media` などは中身が残る場合だけ、`@font-face` は常に残す
 * - インラインのソースマップのコメントは捨てる
 * @param {string} css
 * @param {Set<string>} usedClasses
 * @returns {FilterResult}
 */
export function filterAdminCss(css, usedClasses) {
	// 前のソースマップは読まない（読むと壊れた base64 で落ち、読んでも使わない）
	const root = parse(css, { map: { prev: false } });

	// インラインのソースマップ（ビルド元の全 SCSS を base64 で抱えていて 1MB ある）
	root.walkComments((comment) => {
		if (/^#\s*sourceMappingURL=/.test(comment.text)) {
			comment.remove();
		}
	});

	root.walkRules((rule) => {
		// @keyframes の中の 0% や from は対象外
		if (rule.parent?.type === 'atrule' && rule.parent.name.endsWith('keyframes')) {
			return;
		}
		if (!rule.selectors.some((selector) => keepsSelector(selector, usedClasses))) {
			rule.remove();
		}
	});

	// @keyframes は、残った規則が使うものだけ残す
	const usedAnimations = new Set();
	root.walkDecls(/^animation(?:-name)?$/, (decl) => {
		for (const word of decl.value.split(/[\s,]+/)) {
			usedAnimations.add(word);
		}
	});
	root.walkAtRules(/keyframes$/, (atRule) => {
		if (!usedAnimations.has(atRule.params)) {
			atRule.remove();
		}
	});

	// 空になった @media などを落とす
	let removed = true;
	while (removed) {
		removed = false;
		root.walkAtRules((atRule) => {
			if (
				atRule.nodes !== undefined &&
				atRule.nodes.length === 0 &&
				atRule.name !== 'font-face'
			) {
				atRule.remove();
				removed = true;
			}
		});
	}

	const urls = collectCssUrls(root.toString());

	return { css: `${root.toString().trim()}\n`, urls };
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
