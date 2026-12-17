/**
 * baserCMS のリリースから、v3 の管理画面を再現する素材を作って `outDir` に書き出す（CLI は `import-fixtures.mjs`）。
 *
 * 作業ツリーではなく git の ref（既定はリリースタグ）から読むので、チェックアウトの状態に
 * 左右されず、同じ ref なら同じ結果になる。読む前に ref をコミットに解決し、以降はそのコミットから読む
 * （ブランチなど動く ref でも、`SOURCE.json` のコミットと読んだ内容が食い違わない）。
 * @module
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';

import {
	collectAdminClasses,
	collectCssUrls,
	filterAdminCss,
	themeFile,
} from './admin-theme.mjs';
import { convertAddon } from './convert.mjs';
import { renderBlockStories } from './stories-gen.mjs';

/** プラグインのルート（リポジトリ内） */
const PLUGIN = 'plugins/bc-burger-editor';
/** 管理画面テーマの公開ディレクトリ（リポジトリ内） */
const THEME = 'plugins/bc-admin-third/webroot';

/** 既定の ref。プラグインの `@burger-editor/client` が v3 の版と一致するリリース */
export const DEFAULT_REF = '5.4.3';

/** 出力先に残すファイル（手で書く説明） */
const KEEP = 'README.md';

/**
 * @typedef {object} ImportOptions
 * @property {string} repo baserCMS の git リポジトリ
 * @property {string} [ref] タグ・ブランチ・コミット
 * @property {string} outDir 書き出し先（`README.md` 以外は置き換える）
 */

/**
 * 素材を書き出す。
 * @param {ImportOptions} options
 * @returns {Promise<{ fileCount: number; ref: string; commit: string }>}
 */
export async function importFixtures({ repo, ref = DEFAULT_REF, outDir }) {
	if (ref.startsWith('-')) {
		throw new Error(`invalid ref: ${ref}`);
	}

	/**
	 * @param {string[]} args
	 * @returns {Buffer}
	 */
	const git = (args) =>
		execFileSync('git', ['-C', repo, ...args], {
			encoding: 'buffer',
			maxBuffer: 64 * 1024 * 1024,
			stdio: ['ignore', 'pipe', 'pipe'],
		});

	const commit = git(['rev-parse', `${ref}^{commit}`])
		.toString('utf8')
		.trim();

	// 存在の確認は、コミットのファイル一覧（1 回の git）で行う。git のエラーメッセージ（ロケールで変わる）や
	// 読むたびの git の起動に頼らない
	const paths = new Set(
		git(['ls-tree', '-r', '--name-only', '-z', commit])
			.toString('utf8')
			.split('\0')
			.filter(Boolean),
	);

	/**
	 * @param {string} file リポジトリのルートからのパス
	 * @returns {Buffer | undefined} ファイルが無ければ `undefined`
	 */
	const readBinary = (file) =>
		paths.has(file) ? git(['show', `${commit}:${file}`]) : undefined;

	/**
	 * @param {string} file
	 * @returns {Buffer}
	 */
	const requireBinary = (file) => {
		const content = readBinary(file);
		if (!content) {
			throw new Error(`${ref}:${file}: not found`);
		}
		return content;
	};

	/** @type {Map<string, string | Buffer>} */
	const files = new Map();

	// Addon・設定・DOM
	const converted = convertAddon({
		readText: (file) => readBinary(`${PLUGIN}/${file}`)?.toString('utf8'),
		listDirs: (dir) =>
			git(['ls-tree', '--name-only', '-d', `${commit}:${PLUGIN}/${dir}`])
				.toString('utf8')
				.split('\n')
				.filter(Boolean)
				.toSorted(),
	});
	for (const [file, content] of converted) {
		files.set(file, content);
	}

	// 画像・サンプルファイル（`BcUtil::baseUrl()` + `files/bgeditor/` と、`burger_editor.css` の `../../img/`）
	for (const name of ['bg-sample.png', 'bg-sample.pdf', 'bg-noimage.gif']) {
		files.set(
			`public/files/bgeditor/${name}`,
			requireBinary(`${PLUGIN}/webroot/img/${name}`),
		);
	}
	for (const name of ['edit.png', 'change.png', 'copied-block.svg']) {
		files.set(`public/img/${name}`, requireBinary(`${PLUGIN}/webroot/img/${name}`));
	}

	// baserCMS 側の調整（`BurgerEditorHelper::editor()` が `admin/burger_editor.css` の後に読み込む）
	files.set(
		'public/css/admin/bc_burger_editor.css',
		requireBinary(`${PLUGIN}/webroot/css/admin/bc_burger_editor.css`),
	);

	// 管理画面テーマ
	const adminCssFile = 'css/admin/style.css';
	const usedClasses = collectAdminClasses(
		[...converted]
			.filter(([file]) => file === 'display.html' || file.endsWith('/input.html'))
			.map(([, content]) => content),
	);
	const adminCss = filterAdminCss(
		requireBinary(`${THEME}/${adminCssFile}`).toString('utf8'),
		usedClasses,
	);
	files.set(`public/admin-theme/${adminCssFile}`, adminCss.css);
	for (const url of adminCss.urls) {
		const file = themeFile(adminCssFile, url);
		files.set(`public/admin-theme/${file}`, requireBinary(`${THEME}/${file}`));
	}

	const jqueryUiCssFile = 'css/vendor/jquery-ui/jquery-ui.min.css';
	const jqueryUiCss = requireBinary(`${THEME}/${jqueryUiCssFile}`).toString('utf8');
	files.set(`public/admin-theme/${jqueryUiCssFile}`, jqueryUiCss);
	for (const url of collectCssUrls(jqueryUiCss)) {
		const file = themeFile(jqueryUiCssFile, url);
		files.set(`public/admin-theme/${file}`, requireBinary(`${THEME}/${file}`));
	}

	// ブロックごとの story（Storybook は story を静的にしか見つけられない）
	const category = converted.get('category.json');
	if (category === undefined) {
		throw new Error('category.json is not generated');
	}
	for (const [file, source] of renderBlockStories(JSON.parse(category))) {
		files.set(file, source);
	}

	files.set(
		'SOURCE.json',
		`${JSON.stringify({ repository: 'https://github.com/baserproject/basercms', ref, commit }, null, '\t')}\n`,
	);

	// 書き出し。途中で失敗しても前回の出力が壊れないよう、隣に作ってから入れ替える
	const next = `${outDir}.next`;
	await fs.rm(next, { recursive: true, force: true });
	await fs.mkdir(next, { recursive: true });
	for (const [file, content] of files) {
		const target = path.join(next, file);
		await fs.mkdir(path.dirname(target), { recursive: true });
		await fs.writeFile(target, content);
	}
	try {
		await fs.copyFile(path.join(outDir, KEEP), path.join(next, KEEP));
	} catch (error) {
		if (/** @type {Error & { code?: string }} */ (error).code !== 'ENOENT') {
			throw error;
		}
	}
	await fs.rm(outDir, { recursive: true, force: true });
	await fs.rename(next, outDir);

	return { fileCount: files.size, ref, commit };
}
