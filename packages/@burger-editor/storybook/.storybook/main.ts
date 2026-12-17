import type { StorybookConfig } from '@storybook/html-vite';

import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { mergeConfig } from 'vite';

import clientPkg from '../../client/package.json' with { type: 'json' };

import { filesIn, staticFiles } from './static-files.js';

const dirname = path.dirname(fileURLToPath(import.meta.url));
const packages = path.resolve(dirname, '..', '..');

const config: StorybookConfig = {
	framework: '@storybook/html-vite',
	// 外部への送信をしない（開発と CI の `storybook build` の両方）
	core: { disableTelemetry: true },
	stories: ['../src/stories/**/*.stories.ts', '../src/fixtures/*.stories.ts'],
	addons: [],
	// baserCMS のリリースから写した素材のうち、公開する静的ファイル（画像・管理画面テーマの CSS）
	staticDirs: ['../src/fixtures/public'],
	viteFinal(viteConfig) {
		return mergeConfig(viteConfig, {
			// client の `build.mjs` の `define` と同じ。ここが漏れても、tsc とテストでは見つからない
			define: {
				__BGE_VERSION__: JSON.stringify(clientPkg.version),
			},
			resolve: {
				// client のソースを直接読む（`exports` は IIFE の成果物だけ）。
				// 同じ alias を、ルートの `vitest.config.ts` の storybook プロジェクトと、この package の `tsconfig.json` にも書く
				alias: { '@bge/admin': path.join(packages, 'client', 'src', 'js', 'admin') },
			},
			plugins: [
				staticFiles(
					new Map([
						// burger_editor.css が `../../fonts/` で参照するので、`css/admin/` と `fonts/` を対にして配る
						...filesIn(
							path.join(packages, 'client', 'dist', 'css', 'admin'),
							'css/admin',
							(name) => name === 'burger_editor.css',
						),
						...filesIn(path.join(packages, 'client', 'dist', 'fonts'), 'fonts'),
						...filesIn(path.join(packages, 'css'), 'css', (name) =>
							/^bge_style.*\.css$/.test(name),
						),
					]),
				),
			],
		});
	},
};

export default config;
