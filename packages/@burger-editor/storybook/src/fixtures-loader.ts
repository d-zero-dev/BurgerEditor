/**
 * `src/fixtures/`（`scripts/import-fixtures.mjs` の出力）を `AdminFixtures` にまとめる。
 * @module
 */

import type { AdminFixtures, BgeSetting } from './mount-admin.js';

const blockFiles = import.meta.glob<string>('./fixtures/blocks/*.html', {
	query: '?raw',
	import: 'default',
	eager: true,
});
const panelFiles = import.meta.glob<string>('./fixtures/panel/*.svg', {
	query: '?raw',
	import: 'default',
	eager: true,
});
const inputFiles = import.meta.glob<string>('./fixtures/types/*/input.html', {
	query: '?raw',
	import: 'default',
	eager: true,
});
const initFiles = import.meta.glob<string>('./fixtures/types/*/init.js', {
	query: '?raw',
	import: 'default',
	eager: true,
});
const displayFile = import.meta.glob<string>('./fixtures/display.html', {
	query: '?raw',
	import: 'default',
	eager: true,
});
const jsonFiles = import.meta.glob<unknown>('./fixtures/*.json', {
	import: 'default',
	eager: true,
});

/**
 * @param files glob の結果
 * @param pattern キー（ファイル名）から名前を取り出す正規表現。最初のグループが名前
 */
function byName<T>(files: Record<string, T>, pattern: RegExp): Record<string, T> {
	return Object.fromEntries(
		Object.entries(files).map(([path, content]) => {
			const name = pattern.exec(path)?.[1];
			if (name === undefined) {
				throw new Error(`unexpected fixture path: ${path}`);
			}
			return [name, content];
		}),
	);
}

const IMPORT_COMMAND =
	'yarn workspace @burger-editor/storybook import-fixtures <baserCMS リポジトリ>';

/** `import.meta.glob` の結果。テストで差し替えられるよう、`assembleFixtures` の入力にする */
export interface FixtureFiles {
	blocks: Record<string, string>;
	panels: Record<string, string>;
	inputs: Record<string, string>;
	inits: Record<string, string>;
	display: Record<string, string>;
	json: Record<string, unknown>;
}

/**
 *
 * @param files
 * @param name
 */
function jsonOf<T>(files: FixtureFiles, name: string): T {
	const value = files.json[`./fixtures/${name}.json`];
	if (value === undefined) {
		throw new Error(`fixtures/${name}.json is not found. run "${IMPORT_COMMAND}".`);
	}
	return value as T;
}

/** ソースを記録した `SOURCE.json` */
export interface FixtureSource {
	repository: string;
	ref: string;
	commit: string;
}

/**
 * glob の結果から `AdminFixtures` を組み立てる。足りないファイルは、取り込みの手順つきの例外にする
 * @param files
 */
export function assembleFixtures(files: FixtureFiles): AdminFixtures {
	const [display] = Object.values(files.display);
	if (display === undefined) {
		throw new Error(`fixtures/display.html is not found. run "${IMPORT_COMMAND}".`);
	}
	return {
		display,
		blocks: byName(files.blocks, /\/blocks\/([\w-]+)\.html$/),
		types: jsonOf(files, 'types'),
		inputs: byName(files.inputs, /\/types\/([\w-]+)\/input\.html$/),
		inits: byName(files.inits, /\/types\/([\w-]+)\/init\.js$/),
		panels: byName(files.panels, /\/panel\/([\w-]+)\.svg$/),
		category: jsonOf(files, 'category'),
		blockOptions: jsonOf(files, 'block-options'),
		setting: jsonOf<BgeSetting>(files, 'setting'),
	};
}

const globbed: FixtureFiles = {
	blocks: blockFiles,
	panels: panelFiles,
	inputs: inputFiles,
	inits: initFiles,
	display: displayFile,
	json: jsonFiles,
};

/**
 * 写した素材を読む。
 */
export function loadFixtures(): AdminFixtures {
	return assembleFixtures(globbed);
}

/** 写した素材の出どころ */
export function loadFixtureSource(): FixtureSource {
	return jsonOf(globbed, 'SOURCE');
}

/**
 * 名前のブロックのテンプレートを返す。無ければ（baserCMS 側でブロックが消えた・改名されたとき）例外にする
 * @param fixtures
 * @param blockName
 */
export function requireBlock(fixtures: AdminFixtures, blockName: string) {
	const html = Object.hasOwn(fixtures.blocks, blockName)
		? fixtures.blocks[blockName]
		: undefined;
	if (html === undefined) {
		throw new Error(`block "${blockName}" is not found in fixtures`);
	}
	return html;
}
