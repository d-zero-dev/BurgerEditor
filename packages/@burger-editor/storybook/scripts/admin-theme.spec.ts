import { describe, expect, test } from 'vitest';

import { collectCssUrls, stripSourceMap, themeFile } from './admin-theme.mjs';

describe('stripSourceMap', () => {
	test('インラインのソースマップのコメントだけを捨てる（規則は削らない）', () => {
		const css = stripSourceMap(
			'body * { box-sizing: border-box; }\n.bca-main { font-size: 1.4rem; }\n/*# sourceMappingURL=data:application/json;base64,AAAA */\n',
		);
		expect(css).not.toContain('sourceMappingURL');
		expect(css).toContain('body * { box-sizing: border-box; }');
		expect(css).toContain('.bca-main { font-size: 1.4rem; }');
	});

	test('通常のコメントは残す', () => {
		expect(stripSourceMap('/*! normalize.css */\na { color: red; }')).toContain(
			'/*! normalize.css */',
		);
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

	test('data: URI の中の url() は参照として数えない', () => {
		const urls = collectCssUrls(
			'a { background: url("data:image/svg+xml;charset=utf-8,fill=\'url(%22images%2Fx.png%22)\'") no-repeat, url(images/real.png); }',
		);
		expect(urls).toEqual(['images/real.png']);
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
