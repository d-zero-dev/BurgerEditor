import type TypeEditorDialog from '../editorDialog/TypeEditorDialog.js';

import * as BgE from '../../BgE.js';

import EditorComponent from './EditorComponent.js';

/**
 * ファイル削除要素
 */
export default class UploadFileDeleter extends EditorComponent {
	/**
	 * ファイル削除をリクエストするAPIのURL
	 */
	deleteURL: string | null;

	/**
	 * 削除するファイルのパス
	 */
	#deletePath: string | null = null;

	/**
	 * コンストラクタ
	 * @param el コンポーネントの要素
	 * @param editorDialog コンポーネントを含む編集ダイアログ
	 */
	constructor(el: HTMLElement, editorDialog: TypeEditorDialog) {
		super(el, editorDialog);
		this.node.addEventListener('click', (event) => {
			event.preventDefault();
			void this.#deletes();
		});
		this.deleteURL = BgE.config.api ? BgE.config.api.fileDelete : null;
		BgE.componentObserver.on('bge-file-select', this.#onSelect, this);
	}

	/**
	 * ファイルを削除する
	 *
	 * 削除結果はオブザーバへ通知される
	 */
	async #deletes() {
		if (this.deleteURL) {
			const editorArea = this.editorDialog.el;
			const deleteFileUrl = this.#deletePath;

			if (!deleteFileUrl) {
				alert('ファイルが選択されていません。');
				return;
			}
			if (
				!confirm(
					'ファイルを削除します。よろしいですか?\n※ 記事にて利用中のファイルがあった場合 表示されなくなります',
				)
			) {
				return;
			}

			let token: string | undefined;
			try {
				token = await BgE.getCsrfToken('delete');
			} catch {
				if (this.node.isConnected) {
					BgE.componentObserver.notify('bge-file-delete-error', 'CSRF token error');
				}
				return;
			}
			if (!this.node.isConnected) {
				return;
			}
			try {
				const body = new URLSearchParams({
					file: deleteFileUrl,
					_csrfToken: token ?? '',
				});
				const response = await window.fetch(this.deleteURL, { method: 'POST', body });
				if (!response.ok || (await response.text()) !== '1') {
					throw new Error('File deletion failed');
				}
				if (this.node.isConnected) {
					for (const selected of editorArea.querySelectorAll('div.selected'))
						selected.remove();
					for (const input of editorArea.querySelectorAll<HTMLInputElement>(
						'[name=bge-path]',
					)) {
						if (input.getAttribute('value') === deleteFileUrl) {
							input.value = '';
						}
					}
					BgE.componentObserver.notify('bge-file-delete-success', null);
				}
			} catch {
				if (this.node.isConnected) {
					BgE.componentObserver.notify('bge-file-delete-error', 'Server Error');
				}
			}
		} else {
			// eslint-disable-next-line no-console
			console.warn('削除APIのパスが不明です。');
		}
	}

	#onSelect({ path }: { path: string }) {
		this.#deletePath = path || null;
	}
}
