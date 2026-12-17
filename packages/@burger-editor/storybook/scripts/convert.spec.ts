import { describe, expect, test } from 'vitest';

import { convertAddon } from './convert.mjs';
import { fakePluginFiles } from './fake-plugin.js';

type Files = Record<string, string>;

/**
 * 小さな偽のプラグインを作る
 * @param overrides 上書き・追加するファイル（`undefined` で削除）
 */
function createSource(overrides: Record<string, string | undefined> = {}) {
	const files: Files = { ...fakePluginFiles(), ...overrides } as Files;
	return {
		readText: (path: string) => files[path],
		listDirs(dir: string) {
			const prefix = `${dir}/`;
			const names = new Set<string>();
			for (const path of Object.keys(files)) {
				if (path.startsWith(prefix)) {
					const rest = path.slice(prefix.length);
					if (rest.includes('/')) {
						names.add(rest.split('/')[0]!);
					}
				}
			}
			return [...names].toSorted();
		},
	};
}

describe('convertAddon', () => {
	test('ブロックはタイプのテンプレートを展開し、data-bgb で包む', () => {
		const out = convertAddon(createSource());
		expect(out.get('blocks/image-text2.html')).toBe(
			'<div data-bgb="image-text2" class="bgb-image-text2"><div class="bgt-grid">\n' +
				'\t<div data-bgt="image" data-bgt-ver="2.24.0" class="bgt-container bgt-image-container"><a href="/files/a.png"></a></div>' +
				'\t<div data-bgt="ckeditor" data-bgt-ver="0.0.0" class="bgt-container bgt-ckeditor-container"><div data-bge="ckeditor"></div></div></div>\n' +
				'</div>\n',
		);
	});

	test('version.php が無いタイプの版は 0.0.0', () => {
		const out = convertAddon(createSource());
		expect(JSON.parse(out.get('types.json')!).ckeditor.version).toBe('0.0.0');
		expect(JSON.parse(out.get('types.json')!).image.version).toBe('2.24.0');
	});

	test('types.json の tmpl は type() の出力と同じ', () => {
		const out = convertAddon(createSource());
		expect(JSON.parse(out.get('types.json')!).ckeditor.tmpl).toBe(
			'<div data-bgt="ckeditor" data-bgt-ver="0.0.0" class="bgt-container bgt-ckeditor-container"><div data-bge="ckeditor"></div></div>',
		);
	});

	test('input.php と init.php（<script> 1 つ）を書き出す', () => {
		const out = convertAddon(createSource());
		expect(out.get('types/image/input.html')).toBe('<input name="bge-path">\n');
		expect(out.get('types/image/init.js')).toBe("BgE.registerTypeModule('Image', {});\n");
		expect(out.has('types/ckeditor/init.js')).toBe(false);
	});

	test('エディタ周りの DOM は、ヘルパーの出力を差し込み位置の印にして書き出す', () => {
		const out = convertAddon(createSource());
		expect(out.get('display.html')).toBe(
			'<div id="DefaultBlock" hidden><!--bge:defaultBlock--></div>\n<div id="PanelArea"><!--bge:panelArea--></div>\n',
		);
	});

	test('パネルの svg を書き出す', () => {
		const out = convertAddon(createSource());
		expect(out.get('panel/hr.svg')).toBe('<svg id="hr"></svg>');
	});

	test('カテゴリは順序とラベルの HTML を保つ', () => {
		const out = convertAddon(createSource());
		expect(JSON.parse(out.get('category.json')!)).toEqual([
			{
				name: '画像+テキスト',
				blocks: [{ name: 'image-text2', label: '画像2列<small>テキスト付</small>' }],
			},
			{ name: 'その他', blocks: [{ name: 'hr', label: '区切り線' }] },
		]);
	});

	test('ブロック設定の選択肢は順序と空のキーを保つ', () => {
		const out = convertAddon(createSource());
		const options = JSON.parse(out.get('block-options.json')!);
		expect(Object.entries(options['margin-bottom'])).toEqual([
			['bgb-opt--mb-large', '広い'],
			['', '標準'],
		]);
	});

	test('Bge の設定を書き出す（定数は名前にする）', () => {
		const out = convertAddon(createSource());
		expect(JSON.parse(out.get('setting.json')!)).toEqual({
			defaultImagePopup: true,
			uploadImageSize: { imgSizeWidthMax: 2400 },
			quality: { IMAGETYPE_JPEG: 90 },
		});
	});

	test('知らない PHP を含むと、ファイル名つきで例外になる', () => {
		const source = createSource({ 'Addon/block/hr/index.php': '<?php echo time(); ?>' });
		expect(() => convertAddon(source)).toThrow(
			/Addon\/block\/hr\/index\.php: unknown PHP/,
		);
	});

	test('存在しないタイプを参照すると例外になる', () => {
		const source = createSource({
			'Addon/block/hr/index.php': "<?php $this->BurgerEditor->type('nothing') ?>",
		});
		expect(() => convertAddon(source)).toThrow(/type "nothing" is not found/);
	});

	test('init.php が <script> 1 つでなければ例外になる', () => {
		const source = createSource({
			'Addon/type/image/init.php':
				"<p>x</p><script><?php require('init.js'); ?></script>",
		});
		expect(() => convertAddon(source)).toThrow(/not a single <script>/);
	});

	test('カテゴリにあるブロックの実体が無ければ例外になる', () => {
		const source = createSource({
			'Addon/block/category.php': "<?php\n$bgCategory = ['a' => ['ghost' => 'x']];",
		});
		expect(() => convertAddon(source)).toThrow(/block "ghost" is not found/);
	});

	test('パネルの svg が無ければ例外になる', () => {
		const source = createSource({ 'Addon/block/hr/panel.svg': undefined });
		expect(() => convertAddon(source)).toThrow(/panel\.svg: not found/);
	});

	describe('不正な入力は例外にする', () => {
		test.each([
			[
				'version.php に $version が無い',
				{ 'Addon/type/image/version.php': '<?php // none' },
				/\$version is not found/,
			],
			[
				'Bge が配列でない',
				{ 'config/setting.php': "<?php $config = ['Bge' => 'x'];" },
				/Bge is not an array/,
			],
			[
				'value.php の中の type()',
				{ 'Addon/type/image/value.php': "<?php $this->BurgerEditor->type('x') ?>" },
				/nested type\(\) is not supported/,
			],
			[
				'input.php の中の type()',
				{ 'Addon/type/image/input.php': "<?php $this->BurgerEditor->type('x') ?>" },
				/input\.php: type\(\) is not supported/,
			],
			[
				'init.php の中の type()',
				{ 'Addon/type/image/init.php': "<?php $this->BurgerEditor->type('x') ?>" },
				/init\.php: type\(\) is not supported/,
			],
			[
				'display.php の中の type()',
				{
					'templates/cell/BurgerEditor/display.php':
						"<?php $this->BurgerEditor->type('x') ?>",
				},
				/display\.php: type\(\) is not supported/,
			],
			[
				'init.php があって init.js が無い',
				{ 'Addon/type/image/init.js': undefined },
				/init\.js: not found/,
			],
			[
				'init.js があって init.php が無い',
				{ 'Addon/type/image/init.php': undefined },
				/init\.php: not found/,
			],
			[
				'init.php が <script> 1 つでない',
				{ 'Addon/type/image/init.php': "<p>x</p>\n<?php require('init.js'); ?>" },
				/not a single <script>/,
			],
			[
				'category が連想配列でない',
				{ 'Addon/block/category.php': '<?php $bgCategory = [1, 2];' },
				/is not an associative array/,
			],
			[
				'カテゴリの中が連想配列でない',
				{ 'Addon/block/category.php': "<?php $bgCategory = ['a' => 'b'];" },
				/"a" is not an associative array/,
			],
			[
				'ラベルが文字列でない',
				{
					'Addon/block/category.php':
						"<?php $bgCategory = ['a' => ['hr' => 1, 'image-text2' => 'x']];",
				},
				/"hr" has no label/,
			],
			[
				'カテゴリにあるブロックが blocks/ に無い',
				{
					'Addon/block/category.php':
						"<?php $bgCategory = ['a' => ['hr' => 'x', 'image-text2' => 'y', 'none' => 'z']];",
				},
				/block "none" is not found/,
			],
			[
				'blocks/ にあるブロックがカテゴリに無い',
				{ 'Addon/block/category.php': "<?php $bgCategory = ['a' => ['hr' => 'x']];" },
				/block "image-text2" is not in any category/,
			],
			[
				'free-setting の選択肢があると、display.php の foreach を解釈できない',
				{
					'Addon/block/option.php':
						"<?php $bgBlockConfig = ['free-setting' => ['a' => 'b']];",
					'templates/cell/BurgerEditor/display.php':
						"<?php $bgeConfig = $this->BurgerEditor->getBgeConfig(); ?><?php if (isset($bgeConfig['blockClassOption']['free-setting'])): ?><?php foreach($x as $c): ?><?php endforeach; ?><?php endif; ?>",
				},
				/unknown PHP/,
			],
		] as const)('%s', (_name, overrides, message) => {
			expect(() => convertAddon(createSource(overrides))).toThrow(message);
		});
	});

	test('defaultImagePopup が false なら、href を出さない', () => {
		const out = convertAddon(
			createSource({
				'config/setting.php':
					"<?php $config = ['Bge' => ['defaultImagePopup' => false]];",
			}),
		);
		expect(JSON.parse(out.get('types.json') ?? '{}').image.tmpl).not.toContain('href=');
	});

	test('baseUrl を BcUtil::baseUrl() の値にする', () => {
		const out = convertAddon(createSource(), { baseUrl: '/sub/' });
		expect(JSON.parse(out.get('types.json') ?? '{}').image.tmpl).toContain(
			'href="/sub/files/a.png"',
		);
	});
});
