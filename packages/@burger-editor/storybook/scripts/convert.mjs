/**
 * baserCMS プラグイン `bc-burger-editor` の `Addon/` と設定を、Storybook が読む静的ファイルにする。
 *
 * プラグインの `BurgerEditorHelper`（`defaultBlock()`・`type()`・`typeVersionList()`・`inputArea()`・
 * `panelArea()`・`initArea()`）が実行時に PHP で組み立てている HTML と設定を、同じ形で書き出す。
 * ファイルの取得（git の ref からか、テスト用のメモリ上か）は `AddonSource` に切り離してある。
 * @module
 */

import { expandPhp, parsePhpArrayAfter, toJsonValue } from './php.mjs';

/**
 * プラグインのファイルへの読み取り口。パスはプラグインのルートからの相対パス。
 * @typedef {object} AddonSource
 * @property {(path: string) => string | undefined} readText ファイルが無ければ `undefined`
 * @property {(path: string) => string[]} listDirs 直下のディレクトリ名（ソート済み）
 */

/**
 * `version.php` の `$version = "x.y.z";` から版を取る。`version.php` が無いタイプは `type()` と同じ `0.0.0`。
 * @param {string | undefined} source
 * @param {string} file
 * @returns {string}
 */
function readVersion(source, file) {
	if (source === undefined) {
		return '0.0.0';
	}
	const match = /\$version\s*=\s*(["'])([^"']+)\1\s*;/.exec(source);
	if (!match) {
		throw new Error(`${file}: $version is not found`);
	}
	return match[2] ?? '0.0.0';
}

/**
 * @param {AddonSource} source
 * @param {string} path
 * @returns {string}
 */
function requireText(source, path) {
	const text = source.readText(path);
	if (text === undefined) {
		throw new Error(`${path}: not found`);
	}
	return text;
}

/**
 * @typedef {object} ConvertOptions
 * @property {string} [baseUrl] `BcUtil::baseUrl()` の値。公開ディレクトリ直下に置くので `/`
 */

/**
 * プラグインの Addon と設定を変換する。
 * @param {AddonSource} source
 * @param {ConvertOptions} [options]
 * @returns {Map<string, string>} 出力先の相対パス → 内容
 */
export function convertAddon(source, options = {}) {
	const { baseUrl = '/' } = options;

	/** @type {Map<string, string>} */
	const out = new Map();

	// 設定（`Configure::read('Bge')`）。`defaultImagePopup` の値を、テンプレートの分岐にも使う
	const settingSource = requireText(source, 'config/setting.php');
	const setting = toJsonValue(parsePhpArrayAfter(settingSource, "'Bge' => "));
	if (typeof setting !== 'object' || setting === null || Array.isArray(setting)) {
		throw new Error('config/setting.php: Bge is not an array');
	}
	const defaultImagePopup =
		'defaultImagePopup' in setting ? setting.defaultImagePopup === true : false;
	out.set('setting.json', json(setting));

	// タイプ
	/** @type {Record<string, { version: string; tmpl: string }>} */
	const types = {};
	for (const name of source.listDirs('Addon/type')) {
		const dir = `Addon/type/${name}`;
		const version = readVersion(
			source.readText(`${dir}/version.php`),
			`${dir}/version.php`,
		);
		const value = expandPhp(requireText(source, `${dir}/value.php`), {
			baseUrl,
			defaultImagePopup,
			file: `${dir}/value.php`,
			renderType() {
				throw new Error(`${dir}/value.php: nested type() is not supported`);
			},
		});
		types[name] = {
			version,
			tmpl: `<div data-bgt="${name}" data-bgt-ver="${version}" class="bgt-container bgt-${name}-container">${value}</div>`,
		};

		out.set(
			`types/${name}/input.html`,
			expandPhp(requireText(source, `${dir}/input.php`), {
				baseUrl,
				defaultImagePopup,
				file: `${dir}/input.php`,
				renderType() {
					throw new Error(`${dir}/input.php: type() is not supported`);
				},
			}),
		);

		const initPhp = source.readText(`${dir}/init.php`);
		const initJs = source.readText(`${dir}/init.js`);
		if (initPhp === undefined && initJs !== undefined) {
			// `init.js` は `init.php` が `<script>` に包んで初めてページに出る。`init.php` が無ければ動かない
			throw new Error(`${dir}/init.php: not found (init.js exists)`);
		}
		if (initPhp !== undefined) {
			if (initJs === undefined) {
				throw new Error(`${dir}/init.js: not found`);
			}
			const expanded = expandPhp(initPhp, {
				baseUrl,
				defaultImagePopup,
				file: `${dir}/init.php`,
				initJs,
				renderType() {
					throw new Error(`${dir}/init.php: type() is not supported`);
				},
			});
			// `InitArea` にそのまま出力される。<script> 1 つ以外が出るなら、このスクリプトが知らない形
			const script = /^\s*<script>([\s\S]*)<\/script>\s*$/.exec(expanded);
			if (script?.[1]?.trim() !== initJs.trim()) {
				throw new Error(`${dir}/init.php: it is not a single <script> of init.js`);
			}
			out.set(`types/${name}/init.js`, initJs);
		}
	}
	out.set('types.json', json(types));

	// ブロック（`defaultBlock()`）
	const blockNames = source.listDirs('Addon/block');
	for (const name of blockNames) {
		const dir = `Addon/block/${name}`;
		const body = expandPhp(requireText(source, `${dir}/index.php`), {
			baseUrl,
			defaultImagePopup,
			file: `${dir}/index.php`,
			renderType(typeName) {
				const type = types[typeName];
				if (!type) {
					throw new Error(`${dir}/index.php: type "${typeName}" is not found`);
				}
				return type.tmpl;
			},
		});
		out.set(
			`blocks/${name}.html`,
			`<div data-bgb="${name}" class="bgb-${name}">${body}</div>\n`,
		);
		out.set(`panel/${name}.svg`, requireText(source, `${dir}/panel.svg`));
	}

	// 要素追加パネルのカテゴリ（`panelArea()`）
	const categorySource = requireText(source, 'Addon/block/category.php');
	const category = parsePhpArrayAfter(categorySource, '$bgCategory = ');
	if (!(category instanceof Map)) {
		throw new TypeError(
			'Addon/block/category.php: $bgCategory is not an associative array',
		);
	}
	const categories = [...category].map(([categoryName, blocks]) => {
		if (!(blocks instanceof Map)) {
			throw new TypeError(
				`Addon/block/category.php: "${categoryName}" is not an associative array`,
			);
		}
		return {
			name: categoryName,
			blocks: [...blocks].map(([blockName, label]) => {
				if (typeof label !== 'string') {
					throw new TypeError(`Addon/block/category.php: "${blockName}" has no label`);
				}
				if (!blockNames.includes(blockName)) {
					throw new Error(`Addon/block/category.php: block "${blockName}" is not found`);
				}
				return { name: blockName, label };
			}),
		};
	});
	// パネルに出ないブロックは、story にも出ず、黙って落ちる。ディレクトリにあるものはすべてカテゴリにあるはず
	const categorized = new Set(
		categories.flatMap((item) => item.blocks.map((block) => block.name)),
	);
	for (const name of blockNames) {
		if (!categorized.has(name)) {
			throw new Error(`Addon/block/category.php: block "${name}" is not in any category`);
		}
	}
	out.set('category.json', json(categories));

	// ブロック設定ダイアログの選択肢（`blockClassOption`）
	const optionSource = requireText(source, 'Addon/block/option.php');
	const blockOptions = toJsonValue(parsePhpArrayAfter(optionSource, '$bgBlockConfig = '));
	out.set('block-options.json', json(blockOptions));
	// `free-setting` の選択肢があると、`display.php` が `<select>` を `foreach` で作る（解釈できないので例外になる）
	const hasFreeSetting =
		typeof blockOptions === 'object' &&
		blockOptions !== null &&
		'free-setting' in blockOptions;

	// エディタ周りの DOM（`templates/cell/BurgerEditor/display.php`）。ヘルパーの出力は差し込み位置の印にする
	out.set(
		'display.html',
		expandPhp(requireText(source, 'templates/cell/BurgerEditor/display.php'), {
			baseUrl,
			defaultImagePopup,
			hasFreeSetting,
			file: 'templates/cell/BurgerEditor/display.php',
			ignoredBlocks: [DISPLAY_BLOCK_LIST_LOOP],
			renderSlot: (slot) => `<!--bge:${slot}-->`,
			renderType() {
				throw new Error(
					'templates/cell/BurgerEditor/display.php: type() is not supported',
				);
			},
		}),
	);

	return out;
}

/**
 * `display.php` 冒頭の、ブロックのディレクトリを集める処理。
 * 出力に影響しない（`defaultBlock()` に渡す一覧を作るだけ）ので、この形に限って読み飛ばす。
 */
const DISPLAY_BLOCK_LIST_LOOP =
	/^\$blockList = array\(\);\s*foreach\(\$addonDir as \$path\) \{[\s\S]*closedir\(\$dh\);\s*\}\s*\}$/;

/**
 * @param {unknown} value
 * @returns {string}
 */
function json(value) {
	return `${JSON.stringify(value, null, '\t')}\n`;
}
