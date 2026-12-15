import type { Plugin } from 'vite';

import fs from 'node:fs';
import path from 'node:path';

import { playwright } from '@vitest/browser-playwright';
// @ts-ignore - rollup-plugin-string has type incompatibility with vitest's internal rollup version
import { string } from 'rollup-plugin-string';
import { configDefaults, defineConfig } from 'vitest/config';

import { frontMatterCommands } from './packages/@burger-editor/client/src/__tests__/front-matter-commands.ts';
import { vrCommands } from './packages/@burger-editor/client/src/__tests__/vr/vr-commands.ts';
// @ts-ignore - plain JS module, no ambient types published for it
import {
	createReactCompilerBabelPlugin,
	reactCompilerDisabled,
} from './scripts/react-compiler-babel.js';
import { mediaCommands } from './scripts/vitest-media-commands.ts';
// @ts-ignore - plain JS module, no ambient types published for it
import { assertProjectsGrouped } from './scripts/vitest-project-groups.js';

const blocksPkg = JSON.parse(
	fs.readFileSync('./packages/@burger-editor/blocks/package.json', 'utf8'),
);

// blocks/rollup.config.jsの本番ビルドと同じReact Compiler設定を共有する
// （scripts/react-compiler-babel.js）。テスト側だけコンパイル対象から
// 外れる（コンパイル済み/非コンパイルの混在）と、本番とテストで挙動が
// 食い違いうる。spec.tsx自体はテスト用のハーネスコンポーネントしか
// 含まずコンパイルの恩恵がないため対象から除く
const reactCompilerBabel = () =>
	createReactCompilerBabelPlugin({ exclude: ['node_modules/**', '**/*.spec.tsx'] });

const cssAsRaw = (): Plugin => {
	return {
		name: 'css-as-raw',
		enforce: 'pre',
		resolveId(id, importer) {
			if (id.endsWith('.css') && importer) {
				const importerDir = path.dirname(importer);
				const resolvedPath = path.resolve(importerDir, id);
				return `${resolvedPath}?raw`;
			}
			return null;
		},
	};
};

const jsdomConfig = {
	environment: 'jsdom',
	environmentOptions: {
		jsdom: {
			url: 'https://www.d-zero.co.jp',
		},
	},
};

export default defineConfig({
	test: {
		exclude: ['**/node_modules/**', '**/dist/**'],
		// yarn testはscripts/vitest-project-groups.jsのグループ単位で別プロセス
		// 実行する（#997）。グループ未登録のプロジェクトはyarn testで実行され
		// なくなるため、定義のずれを設定読み込み時に検出する
		projects: assertProjectsGrouped([
			{
				// 公開パッケージの依存の範囲の書き方の検査。リリースラインと各設定ファイルの整合は
				// release-automation の lines-check が検査する（scripts/published-ranges.spec.mjs）。Node のみ
				test: {
					name: 'scripts',
					include: ['scripts/**/*.spec.mjs'],
					environment: 'node',
				},
			},
			{
				// core のうち Node でしか動かないもの。Front Matter を読む gray-matter は
				// Buffer を使うので、ブラウザ（core プロジェクト）では動かない。そういうテストは
				// ファイル名を *.node.spec.ts にする
				test: {
					name: 'core/node',
					include: ['packages/@burger-editor/core/**/*.node.spec.ts'],
					environment: 'node',
				},
			},
			{
				// Vite と esbuild を実際に動かす。esbuild は jsdom の環境では動かない
				// （TextEncoder の Uint8Array が別の realm になる）ので Node で回し、
				// ビルドしたページは各テストが自分の JSDOM で実行する
				test: {
					name: 'build',
					include: ['packages/@burger-editor/build/**/*.spec.ts'],
					environment: 'node',
				},
			},
			{
				test: {
					name: 'default',
					include: [
						'packages/@burger-editor/{cli,file-io,frozen-patty,inspector,legacy,mcp-server,migrator,utils}/**/*.spec.ts',
					],
					...jsdomConfig,
				},
			},
			{
				// Reactエディタコンポーネントのテスト（実Chromium + Testing Library）
				test: {
					name: 'blocks-editor',
					include: ['packages/@burger-editor/blocks/**/*.spec.tsx'],
					setupFiles: ['./packages/@burger-editor/client/src/__tests__/setup.ts'],
					browser: {
						enabled: true,
						provider: playwright(),
						instances: [{ browser: 'chromium' }],
						headless: true,
						viewport: { width: 1280, height: 720 },
						screenshotFailures: false,
					},
					testTimeout: 15_000,
				},
				resolve: {
					alias: {
						// clientはUI/testingエントリをdist経由で提供するため、
						// テストではソースを直接読んでReactインスタンスを揃える
						'@burger-editor/client/ui': path.resolve(
							'./packages/@burger-editor/client/src/ui.ts',
						),
						'@burger-editor/client/testing': path.resolve(
							'./packages/@burger-editor/client/src/testing/index.ts',
						),
					},
				},
				plugins: [
					cssAsRaw(),
					string({ include: ['**/*.html', '**/*.svg'] }),
					...(reactCompilerDisabled ? [] : [reactCompilerBabel()]),
				],
				define: {
					__VERSION__: JSON.stringify(blocksPkg.version),
					__DEBUG__: false,
				},
			},
			{
				test: {
					name: 'blocks',
					include: ['packages/@burger-editor/blocks/**/*.spec.ts'],
					browser: {
						enabled: true,
						provider: playwright(),
						instances: [{ browser: 'chromium' }],
						headless: true,
						viewport: { width: 1280, height: 720 },
						screenshotFailures: false,
						commands: mediaCommands,
					},
					testTimeout: 15_000,
				},
				plugins: [
					cssAsRaw(),
					string({ include: ['**/*.html', '**/*.svg'] }),
					...(reactCompilerDisabled ? [] : [reactCompilerBabel()]),
				],
				define: {
					__VERSION__: JSON.stringify(blocksPkg.version),
					__DEBUG__: false,
				},
			},
			{
				extends: './packages/@burger-editor/client/vite.config.ts',
				test: {
					name: 'client',
					include: ['packages/@burger-editor/client/**/*.spec.{ts,tsx}'],
					exclude: ['**/*.vr.spec.ts'],
					setupFiles: ['./packages/@burger-editor/client/src/__tests__/setup.ts'],
					browser: {
						enabled: true,
						// このプロジェクトのテストはすべて UTC-10 で動く。UTC では、ローカルの日付と
						// UTC の日付がずれる経路をテストで検出できない。夏時間の無い負のオフセット
						// なら、UTC 午前 0 時の日付がローカルで前日になる退行も検出できる
						provider: playwright({ contextOptions: { timezoneId: 'Pacific/Honolulu' } }),
						instances: [{ browser: 'chromium' }],
						headless: true,
						viewport: { width: 1280, height: 720 },
						screenshotFailures: false,
						// frontMatterCommands はビルド済みの core（dist）を読むので、core を変えたら
						// 先に yarn build する
						commands: { ...mediaCommands, ...frontMatterCommands },
					},
					testTimeout: 15_000,
				},
				define: {
					__DEBUG__: false,
				},
			},
			{
				test: {
					name: 'custom-element',
					include: ['packages/@burger-editor/custom-element/**/*.spec.ts'],
					browser: {
						enabled: true,
						provider: playwright(),
						instances: [{ browser: 'chromium' }],
						headless: true,
						viewport: { width: 1280, height: 720 },
						screenshotFailures: false,
					},
				},
			},
			{
				test: {
					name: 'runtime',
					include: ['packages/@burger-editor/runtime/**/*.spec.ts'],
					browser: {
						enabled: true,
						provider: playwright(),
						instances: [{ browser: 'chromium' }],
						headless: true,
						viewport: { width: 1280, height: 720 },
						screenshotFailures: false,
						commands: mediaCommands,
					},
				},
			},
			{
				test: {
					name: 'core',
					include: ['packages/@burger-editor/core/**/*.spec.ts'],
					// Node でしか動かないテスト（*.node.spec.ts）は core/node プロジェクトが回す
					exclude: [...configDefaults.exclude, '**/*.node.spec.ts'],
					browser: {
						enabled: true,
						provider: playwright(),
						instances: [{ browser: 'chromium' }],
						headless: true,
						viewport: { width: 1280, height: 720 },
						screenshotFailures: false,
					},
				},
			},
			{
				extends: './packages/@burger-editor/local/vite.config.ts',
				test: {
					name: 'local',
					include: [
						'packages/@burger-editor/local/**/*.spec.ts',
						'!packages/@burger-editor/local/src/import/**/*.spec.ts',
						'!packages/@burger-editor/local/src/client/**/*.spec.ts',
					],
				},
			},
			{
				extends: './packages/@burger-editor/local/vite.config.ts',
				test: {
					name: 'local/import',
					include: ['packages/@burger-editor/local/src/import/**/*.spec.ts'],
					...jsdomConfig,
				},
			},
			{
				extends: './packages/@burger-editor/local/vite.config.ts',
				test: {
					name: 'local/client',
					include: [
						'packages/@burger-editor/local/src/client/**/*.spec.{ts,tsx}',
						'!packages/@burger-editor/local/src/client/**/*.browser.spec.ts',
					],
					...jsdomConfig,
				},
				resolve: {
					alias: {
						// clientはUIエントリをdist経由で提供するため、テストでは
						// ソースを直接読んでReactインスタンスを揃える
						'@burger-editor/client/ui': path.resolve(
							'./packages/@burger-editor/client/src/ui.ts',
						),
					},
				},
				plugins: [cssAsRaw()],
			},
			{
				// Agent Hub のブラウザ側（agent-link + engine-adapter）を本物の
				// BurgerEditorEngine と組み合わせて実ブラウザで検証する
				test: {
					name: 'local/client-browser',
					include: ['packages/@burger-editor/local/src/client/**/*.browser.spec.ts'],
					browser: {
						enabled: true,
						provider: playwright(),
						instances: [{ browser: 'chromium' }],
						headless: true,
						viewport: { width: 1280, height: 720 },
						screenshotFailures: false,
					},
				},
				resolve: {
					alias: {
						// ビルド済み dist に依存せず core のソースをそのまま読む
						'@burger-editor/core': path.resolve(
							'./packages/@burger-editor/core/src/index.ts',
						),
					},
				},
			},
			{
				test: {
					name: 'vr',
					include: ['packages/@burger-editor/client/src/__tests__/vr/**/*.vr.spec.ts'],
					browser: {
						enabled: true,
						provider: playwright(),
						instances: [{ browser: 'chromium' }],
						headless: true,
						viewport: { width: 1280, height: 720 },
						screenshotFailures: false,
						commands: vrCommands,
					},
					testTimeout: 15_000,
				},
			},
		]),
	},
});
