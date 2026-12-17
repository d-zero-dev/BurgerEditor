import type { MountOptions } from '../mount-admin.js';
import type { StoryObj } from '@storybook/html-vite';

import { loadFixtureSource, loadFixtures } from '../fixtures-loader.js';
import { mountAdmin } from '../mount-admin.js';
import { API_URLS } from '../support/fake-backend.js';

/**
 * 管理画面ページの `<head>` に置く CSS。baserCMS の `layout/default.php` が `<head>` で読む順（リセットの
 * bootstrap、jQuery UI、テーマ本体）のあと、`BurgerEditorHelper::editor()` が読む順に並べる。
 * `ContentArea` が `bge_style_default.css`・`bge_style.css`・`burger_editor.css` を iframe へ移す。
 * @param base 相対 URL の基準
 */
export function adminStylesheets(base: string = document.baseURI) {
	return [
		'admin-theme/css/vendor/bootstrap-4.1.3/bootstrap.css',
		'admin-theme/css/vendor/jquery-ui/jquery-ui.min.css',
		'admin-theme/css/admin/style.css',
		'css/admin/burger_editor.css',
		'css/admin/bc_burger_editor.css',
		'css/bge_style_default.css',
		'css/bge_style.css',
	].map((path) => new URL(path, base).href);
}

/**
 * 管理画面を描く story を作る。
 *
 * 管理画面の初期化は、要素が文書に入ってから（`document.getElementById` で探すので）でなければ
 * できない。Storybook は `render` が返した要素を後から文書に入れるので、`play` で初期化する。
 * @param options
 * @param options.content 本稿の初期コンテンツ
 * @param options.draft 下書き
 * @param options.name story の名前
 */
export function adminStory(options: {
	content?: string;
	draft?: MountOptions['draft'];
	name?: string;
}): StoryObj {
	// 下書きの無い編集画面は、クライアントが `currentContentArea` を初期化せず（本稿／下書きのタブ切替の
	// 中でだけ代入する）、ブロックにマウスを載せると例外になる。baserCMS 標準の固定ページ・ブログ記事の
	// 編集画面は下書きを持つので、既定で下書きありにする
	const draft = options.draft ?? true;
	const fixtures = loadFixtures();
	return {
		...(options.name ? { name: options.name } : {}),
		render: () => document.createElement('div'),
		async play({ canvasElement }) {
			await mountAdmin(canvasElement, fixtures, {
				...(options.content === undefined ? {} : { content: options.content }),
				draft,
				// 素材を写した baserCMS の版（client が機能の有無を判定する）
				cmsVersion: loadFixtureSource().ref,
				api: { ...API_URLS },
				stylesheets: adminStylesheets(),
				waitForStylesheets: true,
			});
		},
	};
}
