/**
 * baserCMS の管理画面ページがグローバルに用意しているものを、Storybook のページに用意する。
 *
 * - jQuery と jQuery UI（ダイアログ・ドラッグ・日付選択）。管理画面は baserCMS 同梱の jQuery UI 1.13 を使うが、
 *   ここでは既知の脆弱性が直った 1.14 系を使う
 * - `$.bcUtil` / `$.bcToken`（baserCMS の管理画面スクリプト）と `$.fn.timepicker`（jQuery Timepicker）の代役
 * - `CKEDITOR` の代役
 * @module
 */

import './jquery-global.js';
import 'jquery-ui/dist/jquery-ui.js';

import { installCkeditorStub } from './ckeditor-stub.js';
import { installGoogleMapsStub } from './google-maps-stub.js';

let installed = false;

/**
 * グローバルを用意する（2 回目以降は何もしない）
 */
export function installGlobals() {
	if (installed) {
		return;
	}
	installed = true;

	$.bcUtil = {
		baseUrl: '',
		showLoader() {
			// 保存ボタンの読み込み表示。Storybook は保存しない
		},
	};
	$.bcToken = {
		key: 'fake-csrf-token',
		requested: true,
		requesting: false,
		check(callback) {
			callback();
		},
		getForm: () => {},
		getHiddenToken: () => '',
		replaceLinkToSubmitToken: () => {},
		submitToken: () => {},
		update(callback) {
			callback();
		},
	};
	// jQuery Timepicker（baserCMS が読み込む）。見た目は通常のテキストボックスのまま
	$.fn.timepicker = function timepicker(this: JQuery) {
		return this;
	};

	installCkeditorStub();
	installGoogleMapsStub();
}
