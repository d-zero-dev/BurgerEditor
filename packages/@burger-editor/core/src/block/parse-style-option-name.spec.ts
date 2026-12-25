import { test, expect } from 'vitest';

import {
	containerTypeOfCategory,
	parseStyleOptionName,
	parseVarReference,
} from './parse-style-option-name.js';

test.each([
	['--bge-options-gap', { category: 'gap', key: null }],
	['--bge-options-gap--2x', { category: 'gap', key: '2x' }],
	['--bge-options-padding-block--x-large', { category: 'padding-block', key: 'x-large' }],
	['--bge-options-_grid_cols--wide', { category: '_grid_cols', key: 'wide' }],
	['--bge-options-見出し--大', { category: '見出し', key: '大' }],
	['--bge-options-gap---x', { category: 'gap', key: '-x' }],
])('%s を分解する', (property, expected) => {
	expect(parseStyleOptionName(property)).toEqual(expected);
});

test.each([
	['--gap--2x', 'プレフィックスが無い'],
	['--bge-options-', 'カテゴリ名が空'],
	['--bge-options---2x', 'カテゴリ名が空'],
	['--bge-options-gap--', '値名が空'],
	['--bge-options-gap--x--y', '-- が 2 つ以上ある'],
])('%s は分解しない（%s）', (property) => {
	expect(parseStyleOptionName(property)).toBeNull();
});

test.each([
	['var(--a)', '--a'],
	['  var(\n\t--a\n)  ', '--a'],
	['var(--a, 1px)', null],
	['var(--a) var(--b)', null],
	['calc(var(--a))', null],
	['--a', null],
])('%j が参照する変数名は %j', (value, expected) => {
	expect(parseVarReference(value)).toBe(expected);
});

test.each([
	['_grid_cols', 'grid'],
	['_inline_gap', 'inline'],
	['_float_width', 'float'],
	['_other_width', null],
	['margin', null],
])('%s が限るコンテナタイプは %j', (category, expected) => {
	expect(containerTypeOfCategory(category)).toBe(expected);
});
