import { afterEach, describe, expect, test } from 'vitest';

import { parseFrontMatter, stringifyWithFrontMatter } from './front-matter.js';

const probe = globalThis as { bgeFrontMatterProbe?: boolean };

afterEach(() => {
	delete probe.bgeFrontMatterProbe;
});

describe('parseFrontMatter: JavaScript の Front Matter は実行せず、エラーにする', () => {
	test.each(['js', 'javascript', 'JS'])('---%s', (language) => {
		const source = [
			`---${language}`,
			'{ title: (globalThis.bgeFrontMatterProbe = true, "A") }',
			'---',
			'<p>本文</p>',
		].join('\n');

		expect(() => parseFrontMatter(source)).toThrow(
			expect.objectContaining({ name: 'JavaScriptFrontMatterError' }),
		);
		expect(probe.bgeFrontMatterProbe).toBeUndefined();
	});
});

describe('stringifyWithFrontMatter: 本文の先頭の JavaScript の Front Matter は実行せず、エラーにする', () => {
	test.each(['js', 'javascript', 'JS'])('---%s', (language) => {
		const html = [
			`---${language}`,
			'{ title: (globalThis.bgeFrontMatterProbe = true, "A") }',
			'---',
			'<p>本文</p>',
		].join('\n');

		expect(() => stringifyWithFrontMatter(html, { title: 'B' })).toThrow(
			expect.objectContaining({ name: 'JavaScriptFrontMatterError' }),
		);
		expect(probe.bgeFrontMatterProbe).toBeUndefined();
	});
});

describe('parseFrontMatter: 読めない Front Matter は、Front Matter が無いものとして扱う', () => {
	test.each([
		['閉じていない配列の YAML', '---\ntitle: [A\n---\n<p>本文</p>'],
		['登録されていない言語（---coffee）', '---coffee\ntitle: "A"\n---\n<p>本文</p>'],
	])('%s', (_, source) => {
		const parsed = parseFrontMatter(source);

		expect(parsed.data).toEqual({});
		expect(parsed.hasFrontMatter).toBe(false);
		expect(parsed.content).toBe(source);
	});
});

describe('parseFrontMatter: YAML と JSON の Front Matter は読む', () => {
	test('YAML', () => {
		const parsed = parseFrontMatter('---\ntitle: A\n---\n<p>本文</p>');

		expect(parsed.data).toEqual({ title: 'A' });
		expect(parsed.content).toBe('<p>本文</p>');
		expect(parsed.hasFrontMatter).toBe(true);
	});

	test('言語名付きの YAML', () => {
		expect(parseFrontMatter('---yaml\ntitle: A\n---\n<p>本文</p>').data).toEqual({
			title: 'A',
		});
	});

	test('JSON', () => {
		expect(parseFrontMatter('---json\n{ "title": "A" }\n---\n<p>本文</p>').data).toEqual({
			title: 'A',
		});
	});

	test('Front Matter が無ければ空のデータ', () => {
		const parsed = parseFrontMatter('<p>本文</p>');

		expect(parsed.data).toEqual({});
		expect(parsed.hasFrontMatter).toBe(false);
	});
});

/**
 * Front Matter 付きの文書を作る
 * @param yaml - Front Matter の YAML（行の配列）
 */
function page(...yaml: string[]) {
	return ['---', ...yaml, '---', '<p>本文</p>'].join('\n');
}

/**
 * 書き出した文書の Front Matter の部分（区切りの `---` の間）
 * @param output - stringifyWithFrontMatter の出力
 */
function frontMatterOf(output: string) {
	const match = /^---\n([\s\S]*?)---\n/.exec(output);
	if (!match) {
		throw new Error(`No Front Matter in ${JSON.stringify(output)}`);
	}
	return match[1];
}

describe('parseFrontMatter: 日付と日時は、書かれた文字列のまま読む', () => {
	test.each([
		['日付', '2026-01-15'],
		['T 区切りの日時', '2026-01-15T23:30:00'],
		['小文字の t 区切りの日時', '2026-01-15t23:30:00'],
		['空白区切りの日時', '2026-01-15 23:30:00'],
		['UTC の日時', '2026-01-15T03:00:00Z'],
		['オフセット付きの日時', '2026-01-15T03:00:00+09:00'],
		['小数の秒とオフセットの日時', '2026-01-15T03:00:00.5+09:00'],
		['空白とオフセットの日時', '2001-12-14 21:59:43.10 -5'],
		['桁の少ない日付', '2026-1-5'],
	])('%s', (_, value) => {
		expect(parseFrontMatter(page(`date: ${value}`)).data).toEqual({ date: value });
	});

	test('引用符付きの日付も文字列', () => {
		expect(parseFrontMatter(page("a: '2026-01-15'", 'b: "2026-01-15"')).data).toEqual({
			a: '2026-01-15',
			b: '2026-01-15',
		});
	});

	test('明示タグ !!timestamp も、書かれた文字列', () => {
		expect(
			parseFrontMatter(page('date: !!timestamp 2026-01-15T03:00:00+09:00')).data,
		).toEqual({
			date: '2026-01-15T03:00:00+09:00',
		});
	});

	test('入れ子と配列の中の日付も文字列', () => {
		expect(
			parseFrontMatter(
				page('event:', '  start: 2026-01-15', 'days: [2026-01-15, 2026-01-16]'),
			).data,
		).toEqual({ event: { start: '2026-01-15' }, days: ['2026-01-15', '2026-01-16'] });
	});
});

describe('parseFrontMatter: YAML 1.2 として読む', () => {
	test.each([
		['yes', 'yes'],
		['on', 'on'],
		['y', 'y'],
		['true', true],
		['False', false],
		['~', null],
		['null', null],
		['012', 12],
		['0o12', 10],
		['0x1F', 31],
		['1e3', 1000],
		['1.5', 1.5],
		['1:20', '1:20'],
		['1_000', '1_000'],
		['0b101', '0b101'],
	])('%s', (source, value) => {
		expect(parseFrontMatter(page(`k: ${source}`)).data).toEqual({ k: value });
	});

	test('y のキーは文字列のまま', () => {
		expect(parseFrontMatter(page('y: 1', 'n: 2')).data).toEqual({ y: 1, n: 2 });
	});

	test('マージキーを展開する', () => {
		expect(
			parseFrontMatter(page('base: &b {x: 1, y: 2}', 'k:', '  <<: *b', '  y: 3')).data,
		).toEqual({ base: { x: 1, y: 2 }, k: { x: 1, y: 3 } });
	});

	test('明示タグ付きの値を読む', () => {
		const { data } = parseFrontMatter(
			page(
				'str: !!str 012',
				'set: !!set {a, b}',
				'omap: !!omap [a: 1, b: 2]',
				'pairs: !!pairs [a: 1, a: 2]',
			),
		);

		expect(data).toEqual({
			str: '012',
			set: { a: null, b: null },
			omap: [{ a: 1 }, { b: 2 }],
			pairs: [
				['a', 1],
				['a', 2],
			],
		});
	});
});

describe('!!binary は Base64 の文字列で読み、元のタグで書き戻す', () => {
	test('読み込み', () => {
		expect(parseFrontMatter(page('bin: !!binary aGVsbG8=')).data).toEqual({
			bin: 'aGVsbG8=',
		});
	});

	test('JSON を通しても、!!binary のまま書き戻す', () => {
		const parsed = parseFrontMatter(page('bin: !!binary aGVsbG8=', 'title: A'));
		// eslint-disable-next-line unicorn/prefer-structured-clone -- local passes the data as JSON, which structuredClone does not imitate (it keeps Date and Uint8Array)
		const data = JSON.parse(JSON.stringify(parsed.data)) as Record<string, unknown>;

		expect(
			frontMatterOf(
				stringifyWithFrontMatter(parsed.content, data, parsed.originalFrontMatter),
			),
		).toBe('bin: !!binary aGVsbG8=\ntitle: A\n');
	});

	test('値を変えた文字列は、ただの文字列として書く', () => {
		expect(
			frontMatterOf(
				stringifyWithFrontMatter(
					'<p>本文</p>',
					{ bin: 'changed' },
					'bin: !!binary aGVsbG8=',
				),
			),
		).toBe('bin: changed\n');
	});

	test('不正な Base64 は読めない Front Matter として扱う', () => {
		expect(parseFrontMatter(page('bin: !!binary "%%%"')).hasFrontMatter).toBe(false);
	});
});

describe('parseFrontMatter: 読めない Front Matter と、空の Front Matter', () => {
	test.each([
		['配列', '- a\n- b'],
		['スカラー', 'just text'],
		['値が null でない !!set', 'set: !!set {a: 1}'],
	])('%s の Front Matter は、読めない Front Matter として本文に残す', (_, yaml) => {
		const source = `---\n${yaml}\n---\n<p>本文</p>`;
		const parsed = parseFrontMatter(source);

		expect(parsed.hasFrontMatter).toBe(false);
		expect(parsed.content).toBe(source);
	});

	test('コメントだけの Front Matter は、空のデータ', () => {
		const parsed = parseFrontMatter('---\n#\n---\n<p>本文</p>');

		expect(parsed.hasFrontMatter).toBe(true);
		expect(parsed.data).toEqual({});
	});

	test('!!set の __proto__ も、ただのキー', () => {
		const { data } = parseFrontMatter(page('set: !!set {__proto__, a}'));
		const set = data.set as Record<string, unknown>;

		expect(Object.keys(set)).toEqual(['__proto__', 'a']);
		expect(Object.getPrototypeOf(set)).toBe(Object.prototype);
	});
});

describe('stringifyWithFrontMatter: 日付と日時は引用符なしで書く', () => {
	test.each([
		['日付', '2026-01-15'],
		['T 区切りの日時', '2026-01-15T23:30:00'],
		['空白区切りの日時', '2026-01-15 23:30:00'],
		['オフセット付きの日時', '2026-01-15T03:00:00+09:00'],
	])('%s', (_, value) => {
		expect(frontMatterOf(stringifyWithFrontMatter('<p>本文</p>', { date: value }))).toBe(
			`date: ${value}\n`,
		);
	});

	test('Date は ISO の日時の文字列にして書く（入れ子と配列の中も）', () => {
		const date = new Date('2026-01-15T00:00:00Z');

		expect(
			frontMatterOf(
				stringifyWithFrontMatter('<p>本文</p>', {
					date,
					event: { start: date },
					days: [date],
				}),
			),
		).toBe(
			[
				'date: 2026-01-15T00:00:00.000Z',
				'event:',
				'  start: 2026-01-15T00:00:00.000Z',
				'days:',
				'  - 2026-01-15T00:00:00.000Z',
				'',
			].join('\n'),
		);
	});
});

describe('stringifyWithFrontMatter: 別の型に読まれうる文字列には引用符を付ける', () => {
	const values = [
		'yes',
		'on',
		'y',
		'true',
		'null',
		'~',
		'',
		'012',
		'0o12',
		'0x1F',
		'1e3',
		'1.5',
		'12:30',
		'1_000',
		'0b101',
		'.inf',
		'<<',
	];

	test.each(values)('%j', (value) => {
		expect(frontMatterOf(stringifyWithFrontMatter('<p>本文</p>', { k: value }))).toMatch(
			/^k: '.*'\n$/,
		);
	});

	test('読み直すと同じ文字列になる', () => {
		const data = Object.fromEntries(values.map((value, index) => [`k${index}`, value]));

		expect(parseFrontMatter(stringifyWithFrontMatter('<p>本文</p>', data)).data).toEqual(
			data,
		);
	});
});

describe('stringifyWithFrontMatter: 日付以外の書き方', () => {
	test('よくある値', () => {
		const output = stringifyWithFrontMatter('<p>本文</p>', {
			title: 'トップページ',
			description: 'a: b #c',
			count: 3,
			ratio: 1.5,
			draft: false,
			empty: null,
			tags: ['news', 'event'],
			author: { name: 'Example', url: 'https://example.com/' },
			body: 'line1\nline2\n',
		});

		expect(output).toBe(
			[
				'---',
				'title: トップページ',
				"description: 'a: b #c'",
				'count: 3',
				'ratio: 1.5',
				'draft: false',
				'empty: null',
				'tags:',
				'  - news',
				'  - event',
				'author:',
				'  name: Example',
				'  url: https://example.com/',
				'body: |',
				'  line1',
				'  line2',
				'---',
				'<p>本文</p>',
				'',
			].join('\n'),
		);
	});

	test('プロトタイプの無いオブジェクトの中の Date も、ISO の日時の文字列にする', () => {
		const event = Object.assign(Object.create(null) as Record<string, unknown>, {
			start: new Date('2026-01-15T00:00:00Z'),
		});

		expect(frontMatterOf(stringifyWithFrontMatter('<p>本文</p>', { event }))).toBe(
			'event:\n  start: 2026-01-15T00:00:00.000Z\n',
		);
	});

	test('不正な Date はエラーにする', () => {
		expect(() =>
			stringifyWithFrontMatter('<p>本文</p>', { date: new Date('invalid') }),
		).toThrow(RangeError);
	});

	test('書けない値はエラーにする（Front Matter を黙って捨てない）', () => {
		expect(() => stringifyWithFrontMatter('<p>本文</p>', { f: () => 1 })).toThrow();
	});
});

describe('stringifyWithFrontMatter: 元の Front Matter の引用符を引き継ぐ', () => {
	test('同じ場所で同じ値の文字列は、元の引用符で書く', () => {
		const original = [
			"single: 'A'",
			'double: "B"',
			'plain: C',
			"date: '2026-01-15'",
		].join('\n');

		expect(
			frontMatterOf(
				stringifyWithFrontMatter(
					'<p>本文</p>',
					{ single: 'A', double: 'B', plain: 'C', date: '2026-01-15' },
					original,
				),
			),
		).toBe(
			["single: 'A'", 'double: "B"', 'plain: C', "date: '2026-01-15'", ''].join('\n'),
		);
	});

	test('値が変わった文字列と新しい文字列は、既定の書き方', () => {
		const original = ["title: 'A'", "date: '2026-01-15'"].join('\n');

		expect(
			frontMatterOf(
				stringifyWithFrontMatter(
					'<p>本文</p>',
					{ title: 'B', date: '2026-12-31', added: '2026-02-01' },
					original,
				),
			),
		).toBe(['title: B', 'date: 2026-12-31', 'added: 2026-02-01', ''].join('\n'));
	});

	test('入れ子と配列の位置で対応させる', () => {
		const original = [
			'event:',
			"  start: '2026-01-15'",
			"days: ['2026-01-15', 2026-01-16]",
		].join('\n');

		expect(
			frontMatterOf(
				stringifyWithFrontMatter(
					'<p>本文</p>',
					{ event: { start: '2026-01-15' }, days: ['2026-01-15', '2026-01-16'] },
					original,
				),
			),
		).toBe(
			[
				'event:',
				"  start: '2026-01-15'",
				'days:',
				"  - '2026-01-15'",
				'  - 2026-01-16',
				'',
			].join('\n'),
		);
	});

	test('明示タグ付きの文字列は引用符を付ける', () => {
		expect(
			frontMatterOf(
				stringifyWithFrontMatter(
					'<p>本文</p>',
					{ id: '2026-01-15' },
					'id: !!str 2026-01-15',
				),
			),
		).toBe("id: '2026-01-15'\n");
	});

	test('マージキーで取り込んだ値は、既定の書き方', () => {
		const original = ["base: &b {d: '2026-01-15'}", 'k:', '  <<: *b'].join('\n');

		expect(
			frontMatterOf(
				stringifyWithFrontMatter(
					'<p>本文</p>',
					{ base: { d: '2026-01-15' }, k: { d: '2026-01-15' } },
					original,
				),
			),
		).toBe(['base:', "  d: '2026-01-15'", 'k:', '  d: 2026-01-15', ''].join('\n'));
	});

	test('読めない元の Front Matter は無視する', () => {
		expect(
			frontMatterOf(stringifyWithFrontMatter('<p>本文</p>', { a: 'A' }, 'a: [unclosed')),
		).toBe('a: A\n');
	});
});

describe('読んで書き戻すと、Front Matter は変わらない', () => {
	/**
	 * Front Matter を読み、local と同じく JSON を通してから、元の Front Matter で書き戻す
	 * @param yaml - Front Matter の YAML
	 */
	function roundTrip(yaml: string) {
		const parsed = parseFrontMatter(`---\n${yaml}---\n<p>本文</p>`);
		// eslint-disable-next-line unicorn/prefer-structured-clone -- local passes the data as JSON, which structuredClone does not imitate (it keeps Date and Uint8Array)
		const data = JSON.parse(JSON.stringify(parsed.data)) as Record<string, unknown>;
		return frontMatterOf(
			stringifyWithFrontMatter(parsed.content, data, parsed.originalFrontMatter),
		);
	}

	test.each([
		'yes',
		'on',
		'1:20',
		'1_000',
		'012',
		'0o12',
		'0x1F',
		'1e3',
		'+12',
		'.5',
		'True',
		'~',
		'Null',
	])('引用符の無い値 %s は、書かれたとおり', (value) => {
		expect(roundTrip(`k: ${value}\nlist: [${value}]\n`)).toBe(
			`k: ${value}\nlist:\n  - ${value}\n`,
		);
	});

	test.each([
		['!!timestamp 2026-01-15T03:00:00+09:00'],
		['!!binary aGVsbG8='],
		['!<tag:yaml.org,2002:binary> aGVsbG8='],
	])('明示タグ付きの値 %s は、同じタグで書く', (value) => {
		expect(roundTrip(`k: ${value}\n`)).toBe(
			`k: ${value.replace(/^!<tag:yaml.org,2002:(\w+)>/, '!!$1')}\n`,
		);
	});

	test('%TAG で定義したハンドルの !!binary も、同じタグで書く', () => {
		const parsed = parseFrontMatter(
			'---\n%TAG !e! tag:yaml.org,2002:\n---\nk: !e!binary aGVsbG8=\n---\n<p>本文</p>',
		);

		expect(
			frontMatterOf(
				stringifyWithFrontMatter(
					'<p>本文</p>',
					{ k: 'aGVsbG8=' },
					'%TAG !e! tag:yaml.org,2002:\n---\nk: !e!binary aGVsbG8=\n',
				),
			),
		).toBe('k: !!binary aGVsbG8=\n');
		expect(parsed).toBeDefined();
	});

	test('!!timestamp は、JSON を通さずに書き戻しても同じタグで書く', () => {
		const parsed = parseFrontMatter(page('date: !!timestamp 2026-01-15'));

		expect(
			frontMatterOf(
				stringifyWithFrontMatter(parsed.content, parsed.data, parsed.originalFrontMatter),
			),
		).toBe('date: !!timestamp 2026-01-15\n');
	});

	test('空の値は、空のまま', () => {
		expect(roundTrip('title: A\ndescription:\nlist:\n  -\n  - a\n')).toBe(
			'title: A\ndescription:\nlist:\n  -\n  - a\n',
		);
	});

	test('数・真偽値・null のキーも、書かれたとおり', () => {
		expect(roundTrip('true: c\n1: a\nnull: d\n012: b\n2024:\n  title: x\n')).toBe(
			'true: c\n1: a\nnull: d\n012: b\n2024:\n  title: x\n',
		);
	});

	test('!!set・!!omap・!!pairs は、同じタグで書く', () => {
		const yaml = [
			'set: !!set {a, b}',
			'omap: !!omap [a: 1, b: 2]',
			'pairs: !!pairs [a: 1, a: 2]',
			'',
		].join('\n');
		const output = roundTrip(yaml);

		expect(output).toBe(
			[
				'set: !!set',
				'  a:',
				'  b:',
				'omap: !!omap',
				'  - a: 1',
				'  - b: 2',
				'pairs: !!pairs',
				'  - a: 1',
				'  - a: 2',
				'',
			].join('\n'),
		);
		expect(parseFrontMatter(`---\n${output}---\n`).data).toEqual(
			parseFrontMatter(`---\n${yaml}---\n`).data,
		);
	});

	test('形が崩れた !!set には、タグを付けない', () => {
		expect(
			frontMatterOf(
				stringifyWithFrontMatter('<p>本文</p>', { set: { a: 1 } }, 'set: !!set {a}'),
			),
		).toBe('set:\n  a: 1\n');
	});

	test.each([
		['フローの中の値', 'list: [a b, c]\n'],
		['空行を挟む複数行の値', 'k: a\n\n  b\n'],
		['80 字を超える値', `k: ${'a '.repeat(50)}b\n`],
		['# を含む値', 'k: a#b\n'],
	])('%s は、読み直すと同じデータ', (_, yaml) => {
		const parsed = parseFrontMatter(`---\n${yaml}---\n<p>本文</p>`);
		const output = stringifyWithFrontMatter(
			parsed.content,
			parsed.data,
			parsed.originalFrontMatter,
		);

		expect(parseFrontMatter(output).data).toEqual(parsed.data);
	});

	test('キーも書かれたとおり', () => {
		const yaml = 'n: 1\n\'y\': 2\n"on": 3\n';
		const parsed = parseFrontMatter(`---\n${yaml}---\n<p>本文</p>`);

		expect(
			frontMatterOf(
				stringifyWithFrontMatter(parsed.content, parsed.data, parsed.originalFrontMatter),
			),
		).toBe(yaml);
	});

	test('複数行の引用符なしのキーも、読み直せる YAML で書く', () => {
		const parsed = parseFrontMatter('---\n? a\n\n  b\n: 1\n---\n<p>本文</p>');

		expect(parsed.data).toEqual({ 'a\nb': 1 });
		expect(
			parseFrontMatter(
				stringifyWithFrontMatter(parsed.content, parsed.data, parsed.originalFrontMatter),
			).data,
		).toEqual({ 'a\nb': 1 });
	});

	test('新しいキーは、元のキーの後ろ', () => {
		expect(
			frontMatterOf(
				stringifyWithFrontMatter(
					'<p>本文</p>',
					{ 1: 'new', b: 'B', a: 'A' },
					'b: B\na: A',
				),
			),
		).toBe("b: B\na: A\n'1': new\n");
	});

	test('新しい値の yes には、引用符を付ける', () => {
		expect(
			frontMatterOf(
				stringifyWithFrontMatter('<p>本文</p>', { a: 'yes', b: 'yes' }, 'a: yes'),
			),
		).toBe("a: yes\nb: 'yes'\n");
	});

	test('値を変えた数は、既定の書き方', () => {
		expect(
			frontMatterOf(
				stringifyWithFrontMatter('<p>本文</p>', { k: 13, b: false }, 'k: 012\nb: True'),
			),
		).toBe('k: 13\nb: false\n');
	});

	test('日付・日時・引用符付きの値・よくある値', () => {
		const yaml = [
			'title: トップページ',
			"subtitle: 'Hello'",
			'date: 2026-01-15',
			'updated: 2026-01-15T03:00:00+09:00',
			"id: '2026-01-16'",
			'draft: false',
			'tags:',
			'  - news',
			"  - '2026-01-17'",
			'',
		].join('\n');
		const parsed = parseFrontMatter(`---\n${yaml}---\n<p>本文</p>`);

		expect(
			frontMatterOf(
				stringifyWithFrontMatter(parsed.content, parsed.data, parsed.originalFrontMatter),
			),
		).toBe(yaml);
	});
});

describe('Front Matter の区切り', () => {
	test.each([
		[
			'BOM の後の Front Matter',
			'\uFEFF---\ntitle: A\n---\n<p>本文</p>',
			{ title: 'A' },
			'<p>本文</p>',
		],
		[
			'CRLF の改行',
			'---\r\ntitle: A\r\n---\r\n<p>本文</p>',
			{ title: 'A' },
			'<p>本文</p>',
		],
		['終了の区切りが無い', '---\ntitle: A\n', { title: 'A' }, ''],
		['言語名 yml', '---yml\ntitle: A\n---\n<p>本文</p>', { title: 'A' }, '<p>本文</p>'],
		['言語名 YAML', '---YAML\ntitle: A\n---\n<p>本文</p>', { title: 'A' }, '<p>本文</p>'],
		[
			'行頭でない --- は区切りでない',
			'---\ntitle: a --- b\n---\n<p>本文</p>',
			{ title: 'a --- b' },
			'<p>本文</p>',
		],
	])('%s', (_, source, data, content) => {
		const parsed = parseFrontMatter(source);

		expect(parsed.data).toEqual(data);
		expect(parsed.content).toBe(content);
		expect(parsed.hasFrontMatter).toBe(true);
	});

	test.each([
		['---- で始まる', '----\ntitle: A\n----\n<p>本文</p>'],
		['--- で始まらない', '<p>---</p>'],
	])('%s ファイルには、Front Matter が無い', (_, source) => {
		const parsed = parseFrontMatter(source);

		expect(parsed.hasFrontMatter).toBe(false);
		expect(parsed.content).toBe(source);
	});

	test.each([['知らない言語名', '---toml\ntitle = "A"\n---\n<p>本文</p>']])(
		'%s は、読めない Front Matter',
		(_, source) => {
			expect(parseFrontMatter(source)).toEqual({
				data: {},
				content: source,
				originalFrontMatter: undefined,
				hasFrontMatter: false,
			});
		},
	);

	test('空の ---js も、JavaScript の Front Matter としてエラーにする', () => {
		expect(() => parseFrontMatter('---js\n---\n<p>本文</p>')).toThrow(
			expect.objectContaining({ name: 'JavaScriptFrontMatterError' }),
		);
	});

	test('大文字の JSON も読む', () => {
		expect(parseFrontMatter('---JSON\n{"title": "A"}\n---\n<p>本文</p>').data).toEqual({
			title: 'A',
		});
	});

	test('本文の先頭の読めない Front Matter は、本文のまま残して書く', () => {
		expect(
			stringifyWithFrontMatter('---\nfoo: [\n---\n<p>本文</p>', { title: 'A' }),
		).toBe('---\ntitle: A\n---\n---\nfoo: [\n---\n<p>本文</p>\n');
	});

	test('本文が Front Matter で始まるときは、そのデータに重ねて書く', () => {
		expect(stringifyWithFrontMatter('---\na: 1\nb: 2\n---\n<p>本文</p>', { b: 3 })).toBe(
			'---\na: 1\nb: 3\n---\n<p>本文</p>\n',
		);
	});

	test('最後の値の末尾の空行（|+）も保つ', () => {
		// 終了の区切りの前の改行は区切りのものなので、値の末尾の空行は 1 つ
		const yaml = 'title: A\nbody: |+\n  line\n\n\n';
		const parsed = parseFrontMatter(`---\n${yaml}---\n<p>本文</p>`);

		expect(parsed.data).toEqual({ title: 'A', body: 'line\n\n' });
		expect(
			parseFrontMatter(
				stringifyWithFrontMatter(parsed.content, parsed.data, parsed.originalFrontMatter),
			).data,
		).toEqual(parsed.data);
	});
});
