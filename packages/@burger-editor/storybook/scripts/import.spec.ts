import { execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import { afterEach, beforeEach, describe, expect, test } from 'vitest';

import { fakePluginFiles } from './fake-plugin.js';
import { importFixtures } from './import.mjs';

const PLUGIN = 'plugins/bc-burger-editor';
const THEME = 'plugins/bc-admin-third/webroot';

/** 偽のリポジトリに置く、プラグイン以外のファイル（画像と管理画面テーマの CSS） */
function assets(): Record<string, string> {
	return {
		[`${PLUGIN}/webroot/img/bg-sample.png`]: 'png',
		[`${PLUGIN}/webroot/img/bg-sample.pdf`]: 'pdf',
		[`${PLUGIN}/webroot/img/bg-noimage.gif`]: 'gif',
		[`${PLUGIN}/webroot/img/edit.png`]: 'edit',
		[`${PLUGIN}/webroot/img/change.png`]: 'change',
		[`${PLUGIN}/webroot/img/copied-block.svg`]: 'svg',
		[`${PLUGIN}/webroot/css/admin/bc_burger_editor.css`]: '.x{}',
		[`${THEME}/css/admin/style.css`]:
			"@font-face { font-family: f; src: url('../webfonts/f.woff2'); }\n.bca-unused { color: red; }\n/*# sourceMappingURL=data:application/json;base64,AAAA */",
		[`${THEME}/css/webfonts/f.woff2`]: 'font',
		[`${THEME}/css/vendor/bootstrap-4.1.3/bootstrap.css`]:
			'/*! bootstrap */\nhtml { font-family: sans-serif; }',
		[`${THEME}/css/vendor/jquery-ui/jquery-ui.min.css`]:
			'.ui-icon { background: url(images/ui-icons.png); }',
		[`${THEME}/css/vendor/jquery-ui/images/ui-icons.png`]: 'icons',
	};
}

let tmp: string;
let repo: string;
let outDir: string;

/**
 * 一時リポジトリで git を実行する
 * @param args
 */
function git(...args: string[]) {
	return execFileSync(
		'git',
		['-C', repo, '-c', 'user.name=test', '-c', 'user.email=test@example.com', ...args],
		{ encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
	).trim();
}

/**
 *
 * @param files
 */
async function writeFiles(files: Record<string, string>) {
	for (const [file, content] of Object.entries(files)) {
		const target = path.join(repo, file);
		await fs.mkdir(path.dirname(target), { recursive: true });
		await fs.writeFile(target, content);
	}
}

/**
 *
 * @param files
 * @param tag
 */
async function commitAll(files: Record<string, string>, tag?: string) {
	await writeFiles(files);
	git('add', '-A');
	git('commit', '-m', 'release');
	if (tag) {
		git('tag', tag);
	}
}

const pluginFiles = () =>
	Object.fromEntries(
		Object.entries(fakePluginFiles()).map(([file, content]) => [
			`${PLUGIN}/${file}`,
			content,
		]),
	);

beforeEach(async () => {
	tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'bge-import-'));
	repo = path.join(tmp, 'repo');
	outDir = path.join(tmp, 'out');
	await fs.mkdir(repo);
	git('init', '--quiet');
});

afterEach(async () => {
	await fs.rm(tmp, { recursive: true, force: true });
});

// git を何度も起動するので、実行環境によっては 5 秒の既定では足りない
describe('importFixtures', { timeout: 60_000 }, () => {
	test('タグのコミットから素材を書き出し、由来を SOURCE.json に記録する', async () => {
		await commitAll({ ...pluginFiles(), ...assets() }, '9.9.9');
		const commit = git('rev-parse', 'HEAD');

		const result = await importFixtures({ repo, ref: '9.9.9', outDir });

		expect(result).toMatchObject({ ref: '9.9.9', commit });
		expect(
			JSON.parse(await fs.readFile(path.join(outDir, 'SOURCE.json'), 'utf8')),
		).toEqual({
			repository: 'https://github.com/baserproject/basercms',
			ref: '9.9.9',
			commit,
		});
		expect(await fs.readFile(path.join(outDir, 'blocks', 'hr.html'), 'utf8')).toBe(
			'<div data-bgb="hr" class="bgb-hr"><hr></div>\n',
		);
		expect(
			await fs.readFile(path.join(outDir, 'public/files/bgeditor/bg-sample.png'), 'utf8'),
		).toBe('png');
		// テーマの CSS が参照するフォントと画像も写す
		expect(
			await fs.readFile(
				path.join(outDir, 'public/admin-theme/css/webfonts/f.woff2'),
				'utf8',
			),
		).toBe('font');
		expect(
			await fs.readFile(
				path.join(outDir, 'public/admin-theme/css/vendor/jquery-ui/images/ui-icons.png'),
				'utf8',
			),
		).toBe('icons');
		// テーマの CSS は、規則を削らずに写す（使われていない `.bca-unused` も残る）。ソースマップだけ捨てる
		const theme = await fs.readFile(
			path.join(outDir, 'public/admin-theme/css/admin/style.css'),
			'utf8',
		);
		expect(theme).toContain('.bca-unused { color: red; }');
		expect(theme).not.toContain('sourceMappingURL');
		expect(
			await fs.readFile(
				path.join(outDir, 'public/admin-theme/css/vendor/bootstrap-4.1.3/bootstrap.css'),
				'utf8',
			),
		).toContain('html { font-family: sans-serif; }');
		// ブロックごとの story も書き出す
		expect(
			await fs.readFile(path.join(outDir, 'blocks-02.stories.ts'), 'utf8'),
		).toContain("export const Hr: Story = blockStory('hr', '区切り線');");
	});

	test('README.md は残し、前回の出力は置き換える', async () => {
		await commitAll({ ...pluginFiles(), ...assets() }, '9.9.9');
		await fs.mkdir(outDir);
		await fs.writeFile(path.join(outDir, 'README.md'), 'keep');
		await fs.writeFile(path.join(outDir, 'stale.txt'), 'old');

		await importFixtures({ repo, ref: '9.9.9', outDir });

		expect(await fs.readFile(path.join(outDir, 'README.md'), 'utf8')).toBe('keep');
		await expect(fs.access(path.join(outDir, 'stale.txt'))).rejects.toThrow();
		await expect(fs.access(`${outDir}.next`)).rejects.toThrow();
	});

	test('作業ツリーの変更ではなく、コミットの内容を読む', async () => {
		await commitAll({ ...pluginFiles(), ...assets() }, '9.9.9');
		await writeFiles({ [`${PLUGIN}/Addon/block/hr/index.php`]: '<hr class="changed">' });

		await importFixtures({ repo, ref: '9.9.9', outDir });

		expect(
			await fs.readFile(path.join(outDir, 'blocks', 'hr.html'), 'utf8'),
		).not.toContain('changed');
	});

	test('動く ref（ブランチ）でも、記録したコミットから読む', async () => {
		await commitAll({ ...pluginFiles(), ...assets() });
		const branch = git('rev-parse', '--abbrev-ref', 'HEAD');
		const commit = git('rev-parse', 'HEAD');

		const result = await importFixtures({ repo, ref: branch, outDir });

		expect(result.commit).toBe(commit);
	});

	test('必要なファイルが無ければ、前回の出力を壊さずに例外', async () => {
		const files = { ...pluginFiles(), ...assets() };
		delete (files as Record<string, string | undefined>)[
			`${PLUGIN}/webroot/img/bg-sample.pdf`
		];
		await commitAll(files, '9.9.9');
		await fs.mkdir(outDir);
		await fs.writeFile(path.join(outDir, 'previous.txt'), 'previous');

		await expect(importFixtures({ repo, ref: '9.9.9', outDir })).rejects.toThrow(
			/bg-sample\.pdf: not found/,
		);
		expect(await fs.readFile(path.join(outDir, 'previous.txt'), 'utf8')).toBe('previous');
	});

	test('存在しない ref は git の失敗として例外（無いファイルと取り違えない）', async () => {
		await commitAll({ ...pluginFiles(), ...assets() }, '9.9.9');
		await expect(importFixtures({ repo, ref: 'no-such-ref', outDir })).rejects.toThrow();
	});

	test('- で始まる ref は拒否する', async () => {
		await expect(importFixtures({ repo, ref: '--output=x', outDir })).rejects.toThrow(
			/invalid ref/,
		);
	});
});
