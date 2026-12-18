import type TypeEditorDialog from '../editorDialog/TypeEditorDialog.js';

import * as BgE from '../../BgE.js';

import UploadFileDeleter from './UploadFileDeleter.js';

/**
 * 画像削除要素
 */
export default class UploadImageDeleter extends UploadFileDeleter {
	/**
	 * コンストラクタ
	 * @param el コンポーネントの要素
	 * @param editorDialog コンポーネントを含む編集ダイアログ
	 */
	constructor(el: HTMLElement, editorDialog: TypeEditorDialog) {
		super(el, editorDialog);
		this.deleteURL = BgE.config.api ? BgE.config.api.imgDelete : null;
	}
}
