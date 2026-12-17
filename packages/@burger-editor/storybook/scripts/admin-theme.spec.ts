import { describe, expect, test } from 'vitest';

import {
	collectAdminClasses,
	collectCssUrls,
	filterAdminCss,
	themeFile,
} from './admin-theme.mjs';

describe('collectAdminClasses', () => {
	test('属性値の位置を問わず、bca-* で始まる語を集める（class 属性かどうかは見ない）', () => {
		const classes = collectAdminClasses([
			'<label class="bca-checkbox"><input class="bca-checkbox__input foo"></label>',
			'<input class="bca-textbox__input" data-x="bca-not-class-but-matched">',
			'<div class="other">',
		]);
		expect([...classes].toSorted()).toEqual([
			'bca-checkbox',
			'bca-checkbox__input',
			'bca-not-class-but-matched',
			'bca-textbox__input',
		]);
	});
});

describe('filterAdminCss', () => {
	const used = new Set(['bca-checkbox__input']);

	test('使うクラス・ui-*・基本の要素の規則だけを残す', () => {
		const { css } = filterAdminCss(
			[
				'body { margin: 0; }',
				'.bca-checkbox__input:checked + .bca-checkbox__label { color: red; }',
				'.bca-nav { display: none; }',
				'.ui-dialog { padding: 1px; }',
				'.unknown .deep { color: blue; }',
				'div.bca-btn { color: green; }',
			].join('\n'),
			used,
		);
		expect(css).toContain('body');
		expect(css).toContain('.bca-checkbox__input:checked');
		expect(css).toContain('.ui-dialog');
		expect(css).not.toContain('.bca-nav');
		expect(css).not.toContain('.unknown');
		expect(css).not.toContain('.bca-btn');
	});

	test('クラスも id も持たないセレクタ（body * など）は残す', () => {
		const { css } = filterAdminCss(
			[
				'body * { box-sizing: border-box; }',
				'[hidden] { display: none; }',
				'table th { font-weight: bold; }',
				'input[type="text"] { color: red; }',
				'#Header { color: blue; }',
				'a[href=".x"] { color: green; }',
			].join('\n'),
			new Set(),
		);
		expect(css).toContain('body *');
		expect(css).toContain('[hidden]');
		expect(css).toContain('table th');
		expect(css).toContain('input[type="text"]');
		expect(css).not.toContain('#Header');
		// 属性値の中の `.` を、クラスと取り違えない
		expect(css).toContain('a[href=".x"]');
	});

	test('カンマ区切りのどれかが該当すれば規則ごと残す', () => {
		const { css } = filterAdminCss(
			'.bca-nav, .bca-checkbox__input { color: red; }',
			used,
		);
		expect(css).toContain('.bca-nav, .bca-checkbox__input');
	});

	test('@media は中身が残る場合だけ残る。@font-face は常に残る', () => {
		const { css } = filterAdminCss(
			[
				'@font-face { font-family: F; src: url("../webfonts/f.woff2") format("woff2"); }',
				'@media (min-width: 1px) { .bca-nav { color: red; } }',
				'@media (min-width: 2px) { .bca-checkbox__input { color: red; } }',
			].join('\n'),
			used,
		);
		expect(css).toContain('@font-face');
		expect(css).not.toContain('min-width: 1px');
		expect(css).toContain('min-width: 2px');
	});

	test('@keyframes は残った規則が使うものだけ残す', () => {
		const { css } = filterAdminCss(
			[
				'@keyframes spin { from { opacity: 0; } to { opacity: 1; } }',
				'@keyframes unused { from { opacity: 0; } to { opacity: 1; } }',
				'.bca-checkbox__input { animation: spin 1s linear; }',
			].join('\n'),
			used,
		);
		expect(css).toContain('@keyframes spin');
		expect(css).not.toContain('@keyframes unused');
	});

	test('インラインのソースマップのコメントは捨てる', () => {
		const { css } = filterAdminCss(
			'.bca-checkbox__input { color: red; }\n/*# sourceMappingURL=data:application/json;base64,AAAA */',
			used,
		);
		expect(css).not.toContain('sourceMappingURL');
		expect(css).toContain('.bca-checkbox__input');
	});

	test('コメントの中の url() は参照として数えない', () => {
		const { urls } = filterAdminCss(
			'/*! theme?icons=url(%22images%2Fx.png%22) */\n.bca-checkbox__input { background: url(images/real.png); }',
			used,
		);
		expect(urls).toEqual(['images/real.png']);
	});

	test('data: URI の中の url() は参照として数えない', () => {
		const { urls } = filterAdminCss(
			'.bca-checkbox__input { background: url("data:image/svg+xml;charset=utf-8,%3Csvg fill=\'url(%22images%2Fx.png%22)\'%3E") no-repeat, url(images/real.png); }',
			used,
		);
		expect(urls).toEqual(['images/real.png']);
	});

	test('残した規則が参照する url() を返す（data: と外部 URL と ?# は除く）', () => {
		const { urls } = filterAdminCss(
			[
				'@font-face { font-family: F; src: url("../webfonts/f.woff2?v=1#x") format("woff2"), url(data:font/woff;base64,AAAA); }',
				'.bca-checkbox__input { background: url(images/a.png), url(https://example.com/b.png); }',
				'.bca-nav { background: url(images/dropped.png); }',
			].join('\n'),
			used,
		);
		expect(urls).toEqual(['../webfonts/f.woff2', 'images/a.png']);
	});
});

describe('collectCssUrls', () => {
	test('ファイルを指す url() だけを集める（フラグメント・data:・外部 URL・?# 以降は除く）', () => {
		const urls = collectCssUrls(
			[
				'a { background: url(../img/a.png?v=1#x); }',
				'b { filter: url(#blur); }',
				'c { background: url("data:image/svg+xml;utf8,<svg></svg>"); }',
				'd { background: url(https://example.com/x.png); }',
				'e { background: url(//example.com/y.png); }',
				"f { background: url(  '../img/b.png'  ); }",
				'/* url(../img/commented.png) */',
			].join('\n'),
		);
		expect(urls).toEqual(['../img/a.png', '../img/b.png']);
	});
});

describe('themeFile', () => {
	test('参照元の CSS からの相対パスを、テーマのルートからのパスにする', () => {
		expect(themeFile('css/admin/style.css', '../webfonts/a.woff2')).toBe(
			'css/webfonts/a.woff2',
		);
		expect(themeFile('css/vendor/jquery-ui/jquery-ui.min.css', 'images/a.png')).toBe(
			'css/vendor/jquery-ui/images/a.png',
		);
	});

	test.each(['../../../etc/passwd', '../../../../x.png'])(
		'ルートの外を指す %s は例外',
		(url) => {
			expect(() => themeFile('css/admin/style.css', url)).toThrow(
				/outside the theme directory/,
			);
		},
	);
});
