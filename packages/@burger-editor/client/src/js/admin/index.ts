/**
 * 管理画面エントリポイント。
 * BgE を window に公開し、Addon/type/{name}/init.js からグローバル参照可能にする。
 * @module
 */

import 'core-js';

import * as BgE from './BgE.js';

// @ts-ignore
window['BgE'] = BgE;
