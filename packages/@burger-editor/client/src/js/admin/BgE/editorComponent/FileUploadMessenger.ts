import type TypeEditorDialog from '../editorDialog/TypeEditorDialog.js';

import * as BgE from '../../BgE.js';

import EditorComponent from './EditorComponent.js';

/**
 * ファイルアップロードメッセンジャークラス
 */
export default class FileUploadMessenger extends EditorComponent {
	#hideTimer?: number;
	/**
	 * コンストラクタ
	 * @param el コンポーネントの要素
	 * @param module コンポーネントが使用されるタイプモジュール
	 * @param editorDialog
	 */
	constructor(el: HTMLElement, editorDialog: TypeEditorDialog) {
		super(el, editorDialog);
		BgE.componentObserver.on('bge-file-upload-complete', this.#uploadComplete, this);
		BgE.componentObserver.on('bge-file-upload-error', this.#uploadError, this);
		BgE.componentObserver.on('bge-file-delete-success', this.#deleteSuccess, this);
		BgE.componentObserver.on('bge-file-delete-error', this.#deleteError, this);
	}

	#deleteError(error: string) {
		this.#show(`ファイルの削除に失敗しました（${error}）`, 'red');
	}

	#deleteSuccess() {
		this.#show('ファイルの削除が完了しました', 'green');
	}

	#show(message: string, color: 'red' | 'green') {
		const label = document.createElement('p');
		label.style.color = color;
		label.textContent = message;
		this.node.replaceChildren(label);
		this.node.style.display = 'block';
		this.node.animate?.([{ opacity: 0 }, { opacity: 1 }], 400);
		window.clearTimeout(this.#hideTimer);
		this.#hideTimer = window.setTimeout(() => {
			this.node.replaceChildren();
			this.node.style.display = 'none';
		}, 2900);
	}
	#uploadComplete() {
		this.#show('アップロードが完了しました', 'green');
	}

	#uploadError(error: string) {
		this.#show(`アップロードに失敗しました（${error}）`, 'red');
	}
}
