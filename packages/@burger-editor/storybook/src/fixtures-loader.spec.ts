import { beforeAll, describe, expect, test } from 'vitest';

import { renderBlockStories } from '../scripts/stories-gen.mjs';

import {
	assembleFixtures,
	loadFixtureSource,
	loadFixtures,
	requireBlock,
} from './fixtures-loader.js';

const stories = import.meta.glob<string>('./fixtures/blocks-*.stories.ts', {
	query: '?raw',
	import: 'default',
	eager: true,
});

let fixtures: ReturnType<typeof loadFixtures>;

beforeAll(() => {
	fixtures = loadFixtures();
});

describe('fixtures の整合', () => {
	test('パネルに並ぶブロックには、すべてテンプレートとアイコンがある', () => {
		const names = fixtures.category.flatMap((category) =>
			category.blocks.map((block) => block.name),
		);
		expect(names.length).toBeGreaterThan(0);
		for (const name of names) {
			expect(fixtures.blocks[name], `blocks/${name}.html`).toBeTypeOf('string');
			expect(fixtures.panels[name], `panel/${name}.svg`).toBeTypeOf('string');
		}
	});

	test('パネルに並ぶブロックと blocks/ は過不足なく対応する', () => {
		const names = fixtures.category.flatMap((category) =>
			category.blocks.map((block) => block.name),
		);
		expect(Object.keys(fixtures.blocks).toSorted()).toEqual(names.toSorted());
	});

	test('ブロックのタイプは、すべて編集フォームを持つ', () => {
		for (const name of Object.keys(fixtures.types)) {
			expect(fixtures.inputs[name], `types/${name}/input.html`).toBeTypeOf('string');
		}
	});

	test('PHP が残っていない', () => {
		const all = [
			...Object.values(fixtures.blocks),
			...Object.values(fixtures.panels),
			...Object.values(fixtures.inputs),
			...Object.values(fixtures.inits),
			fixtures.display,
		];
		for (const source of all) {
			expect(source).not.toMatch(/<\?(php|=)/);
		}
	});

	test('由来（リポジトリ・版・コミット）を持つ', () => {
		const source = loadFixtureSource();
		expect(source.repository).toMatch(/^https:\/\//);
		expect(source.ref).not.toBe('');
		expect(source.commit).toMatch(/^[\da-f]{40}$/);
	});
});

describe('写した story と category.json', () => {
	test('書き出された blocks-NN.stories.ts は、今の category.json から作るものと同じ', () => {
		const expected = renderBlockStories(fixtures.category);
		const actual = Object.fromEntries(
			Object.entries(stories).map(([file, source]) => [
				file.replace('./fixtures/', ''),
				source,
			]),
		);
		expect(actual).toEqual(Object.fromEntries(expected));
	});
});

describe('assembleFixtures', () => {
	const files = () => ({
		blocks: { './fixtures/blocks/hr.html': '<hr>' },
		panels: { './fixtures/panel/hr.svg': '<svg></svg>' },
		inputs: { './fixtures/types/hr/input.html': '<i>' },
		inits: { './fixtures/types/hr/init.js': '' },
		display: { './fixtures/display.html': '<d>' },
		json: {
			'./fixtures/types.json': { hr: {} },
			'./fixtures/category.json': [],
			'./fixtures/block-options.json': {},
			'./fixtures/setting.json': {},
		},
	});

	test('ファイル名から名前を取り出して組み立てる', () => {
		expect(assembleFixtures(files())).toMatchObject({
			display: '<d>',
			blocks: { hr: '<hr>' },
			panels: { hr: '<svg></svg>' },
			inputs: { hr: '<i>' },
			inits: { hr: '' },
			types: { hr: {} },
		});
	});

	test('display.html が無ければ、取り込みの手順つきの例外', () => {
		expect(() => assembleFixtures({ ...files(), display: {} })).toThrow(
			/display\.html is not found.*import-fixtures/,
		);
	});

	test('JSON が無ければ、取り込みの手順つきの例外', () => {
		const broken = files();
		delete (broken.json as Record<string, unknown>)['./fixtures/types.json'];
		expect(() => assembleFixtures(broken)).toThrow(
			/types\.json is not found.*import-fixtures/,
		);
	});

	test('想定外のパスは例外', () => {
		expect(() =>
			assembleFixtures({ ...files(), blocks: { './fixtures/blocks/a/b.html': 'x' } }),
		).toThrow(/unexpected fixture path/);
	});
});

describe('requireBlock', () => {
	test('テンプレートを返す。無ければ（Object のプロパティ名でも）例外', () => {
		expect(requireBlock(fixtures, 'hr')).toBe(fixtures.blocks.hr);
		expect(() => requireBlock(fixtures, 'nope')).toThrow(/not found/);
		expect(() => requireBlock(fixtures, 'constructor')).toThrow(/not found/);
	});
});
