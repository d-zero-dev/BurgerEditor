import { describe, expect, test } from 'vitest';

import {
	BUILT_IN_CAROUSEL_PATTERNS,
	CarouselPatternConfigError,
	resolveCarouselPatterns,
} from './patterns.js';

/**
 * Resolve an entry the type would not allow, and return the error it raises.
 * @param patterns - `itemOptions.carousel.patterns` as a config file could carry it
 */
function errorOf(patterns: unknown): Error {
	try {
		resolveCarouselPatterns(patterns as never);
	} catch (error) {
		expect(error).toBeInstanceOf(CarouselPatternConfigError);
		return error as Error;
	}
	throw new Error('resolveCarouselPatterns did not throw');
}

describe('resolveCarouselPatterns', () => {
	test('省略すると、実装のある組み込みパターンを既定の順序で返し、先頭が既定になる', () => {
		const resolved = resolveCarouselPatterns();
		expect(resolved.patterns).toEqual([
			{ name: 'native', label: 'ブラウザ標準', useProps: ['slidesPerView'] },
		]);
		expect(resolved.defaultPattern).toBe('native');
	});

	test('native の既定の useProps は slidesPerView だけで、accessibleName を含めない', () => {
		expect(BUILT_IN_CAROUSEL_PATTERNS.map((p) => p.name)).toEqual(['native']);
		expect(BUILT_IN_CAROUSEL_PATTERNS[0]?.useProps).toEqual(['slidesPerView']);
	});

	test('明示した配列は組み込みとマージせず完全に置き換え、先頭が既定になる', () => {
		const resolved = resolveCarouselPatterns([
			{ name: 'cards', label: 'カード', module: './cards.js', useProps: ['loop'] },
			'native',
		]);
		expect(resolved.patterns.map((p) => p.name)).toEqual(['cards', 'native']);
		expect(resolved.defaultPattern).toBe('cards');
	});

	test('明示した配列が native を含まなければ、native は選択肢に入らない', () => {
		const resolved = resolveCarouselPatterns([
			{ name: 'cards', label: 'カード', module: './cards.js' },
		]);
		expect(resolved.patterns.map((p) => p.name)).toEqual(['cards']);
	});

	test('空配列は、省略を勧める理由つきで設定エラーにする', () => {
		expect(errorOf([]).message).toMatch(/at least one pattern; omit it/);
	});

	test('文字列は組み込み名で、組み込みの label と既定の useProps になる', () => {
		const resolved = resolveCarouselPatterns(['native']);
		expect(resolved.patterns).toEqual([
			{ name: 'native', label: 'ブラウザ標準', useProps: ['slidesPerView'] },
		]);
	});

	test('組み込みでない文字列は、位置つきで設定エラーにする', () => {
		expect(errorOf(['native', 'cards']).message).toMatch(
			/patterns\[1\]: "cards" is not a built-in pattern/,
		);
	});

	test.each(['arrows', 'tabs', 'scroll'])(
		'実装の無い組み込み名 %s は、組み込みだが使えないと伝えて設定エラーにする',
		(name) => {
			expect(errorOf([name]).message).toMatch(
				new RegExp(`"${name}" is a built-in pattern name without an implementation`),
			);
		},
	);

	test('オブジェクトで useProps を省略すると、組み込み名でも [] になる（既定を継承しない）', () => {
		const resolved = resolveCarouselPatterns([
			{
				name: 'native',
				label: '独自の native',
				module: './native-polyfill.js',
				override: true,
			},
		]);
		expect(resolved.patterns).toEqual([
			{ name: 'native', label: '独自の native', useProps: [] },
		]);
	});

	test('オブジェクトで module を省略した組み込み名も、useProps は省略すれば [] になる', () => {
		const resolved = resolveCarouselPatterns([{ name: 'native', label: 'N' }]);
		expect(resolved.patterns[0]?.useProps).toEqual([]);
	});

	test('組み込みでない名前で module を省略しても、解決関数は通す（module の有無はモジュールを解決する側が見る）', () => {
		const resolved = resolveCarouselPatterns([{ name: 'cards', label: 'カード' }]);
		expect(resolved.patterns.map((p) => p.name)).toEqual(['cards']);
	});

	test('useProps の pattern は、表示と保存の対象外なので取り除き、重複も畳む', () => {
		const resolved = resolveCarouselPatterns([
			{ name: 'a', label: 'A', module: './a.js', useProps: ['pattern', 'loop', 'loop'] },
		]);
		expect(resolved.patterns[0]?.useProps).toEqual(['loop']);
	});

	test('useProps に未知のプロパティ名があると、位置つきで設定エラーにする', () => {
		expect(
			errorOf([{ name: 'a', label: 'A', module: './a.js', useProps: ['effect'] }])
				.message,
		).toMatch(/patterns\[0\]\.useProps has "effect", which CarouselProps does not have/);
	});

	test.each([
		['配列でない', 'loop', /useProps must be an array/],
		['文字列でない要素を含む', [1], /useProps has "1"/],
	])('useProps が%sと設定エラーにする', (_, useProps, message) => {
		expect(
			errorOf([{ name: 'a', label: 'A', module: './a.js', useProps }]).message,
		).toMatch(message);
	});

	test.each([
		[
			'名前が同じ custom 同士',
			[
				{ name: 'a', label: 'A', module: './a.js' },
				{ name: 'a', label: 'B', module: './b.js' },
			],
		],
		['組み込み名の文字列が 2 回', ['native', 'native']],
		[
			'組み込み名の文字列と、同じ名前の custom',
			['native', { name: 'native', label: 'N' }],
		],
	])('名前の重複（%s）は設定エラーにする', (_, patterns) => {
		expect(errorOf(patterns).message).toMatch(/the name "\w+" more than once/);
	});

	test.each([
		[
			'name が空',
			{ name: '', label: 'A', module: './a.js' },
			/patterns\[0\]\.name must be/,
		],
		[
			'label が空',
			{ name: 'a', label: '', module: './a.js' },
			/patterns\[0\]\.label must be/,
		],
		['label が無い', { name: 'a', module: './a.js' }, /patterns\[0\]\.label must be/],
		[
			'module が数',
			{ name: 'a', label: 'A', module: 123 },
			/patterns\[0\]\.module must be/,
		],
		[
			'module が空文字',
			{ name: 'a', label: 'A', module: '' },
			/patterns\[0\]\.module must be/,
		],
		[
			'override が真偽値でない',
			{ name: 'a', label: 'A', module: './a.js', override: 'yes' },
			/patterns\[0\]\.override must be a boolean/,
		],
		['数', 1, /patterns\[0\] must be a built-in pattern name or an object/],
		['null', null, /patterns\[0\] must be a built-in pattern name or an object/],
		['配列', [], /patterns\[0\] must be a built-in pattern name or an object/],
	])('不正なエントリー（%s）は、位置つきで設定エラーにする', (_, entry, message) => {
		expect(errorOf([entry]).message).toMatch(message);
	});

	test.each([['native'], [null], [{}]])(
		'patterns が配列でない（%j）と設定エラーにする',
		(patterns) => {
			expect(errorOf(patterns).message).toMatch(/patterns must be an array/);
		},
	);

	test('結果は module と override を含まない（シリアライズできる）', () => {
		const resolved = resolveCarouselPatterns([
			{
				name: 'a',
				label: 'A',
				module: () => () => {},
				override: false,
				useProps: ['loop'],
			},
		]);
		expect(resolved).toStrictEqual({
			patterns: [{ name: 'a', label: 'A', useProps: ['loop'] }],
			defaultPattern: 'a',
		});
	});

	test('解決した結果をもう一度解決しても同じになる（冪等）', () => {
		const once = resolveCarouselPatterns([
			{ name: 'a', label: 'A', module: './a.js', useProps: ['loop'] },
			'native',
		]);
		const twice = resolveCarouselPatterns(once.patterns);
		expect(twice).toEqual(once);
	});

	test('結果は組み込みの表と共有しない（書き換えても、次の結果と表は変わらない）', () => {
		const omitted = resolveCarouselPatterns();
		const named = resolveCarouselPatterns(['native']);
		(omitted.patterns[0]?.useProps as string[]).push('loop');
		(named.patterns[0]?.useProps as string[]).push('autoplay');

		expect(BUILT_IN_CAROUSEL_PATTERNS[0]?.useProps).toEqual(['slidesPerView']);
		expect(resolveCarouselPatterns().patterns[0]?.useProps).toEqual(['slidesPerView']);
		expect(resolveCarouselPatterns(['native']).patterns[0]?.useProps).toEqual([
			'slidesPerView',
		]);
	});
});
