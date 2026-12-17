import type TypeEditorDialog from '../editorDialog/TypeEditorDialog.js';

import * as BgE from '../../BgE.js';

import EditorComponent from './EditorComponent.js';

/**
 * ファイルアップロードAPIのレスポンス
 */
export interface IFileUploaderResponse {
	error: boolean;
	data: IUploadFileInfo[];
	pagination: IPaginationInfo;
}

/**
 * アップロードしたファイルの情報
 */
export interface IUploadFileInfo {
	/**
	 * ファイルID
	 * @deprecated
	 */
	fileId: string;

	/**
	 * @since 5.0.0
	 */
	fileid: string;

	/**
	 * タイムスタンプ
	 */
	filetime: string;

	/**
	 * ファイル名
	 */
	name: string;

	/**
	 * オリジナルファイル容量
	 */
	original: number;

	/**
	 * ファイル容量
	 */
	size: number;

	/**
	 * サムネイル画像のファイル容量
	 */
	thumb: number;

	/**
	 * ファイルのURL
	 */
	url: string;
}

/**
 * アップロードファイルリストのページネーション情報
 */
export interface IPaginationInfo {
	/**
	 * ページネーションの最大ページ数
	 */
	pageMaxNumber: number;

	/**
	 * 現在表示ページ番号
	 */
	currentPageNumber: string;

	/**
	 * 選択済みファイルID
	 */
	selectedFileId: string;
}

/**
 * ファイルアップロードのHTTP通信を担うコア処理
 */
class UploaderCore {
	#name: string;
	#url: string;

	constructor(name: string, url: string) {
		this.#name = name;
		this.#url = url;
	}

	/**
	 * ファイルをサーバへ送信する。
	 * @param file ファイル
	 * @param token CSRF トークン
	 * @param signal 編集ダイアログの終了通知
	 */
	send(file: File, token: string | undefined, signal: AbortSignal) {
		const body = new FormData();
		body.append(this.#name, file, file.name);
		if (token) {
			body.append('_csrfToken', token);
		}
		const xhr = new XMLHttpRequest();
		xhr.addEventListener('load', () => {
			if (signal.aborted) return;
			let result: IFileUploaderResponse;
			try {
				if (xhr.status < 200 || xhr.status >= 300) throw new Error('HTTP error');
				result = JSON.parse(xhr.responseText) as IFileUploaderResponse;
				if (!result || result.error) throw new Error('Upload error');
			} catch {
				BgE.componentObserver.notify('bge-file-upload-error', 'Server Error');
				return;
			}
			BgE.componentObserver.notify('bge-file-upload-complete', result);
		});
		xhr.addEventListener('error', () => {
			if (!signal.aborted)
				BgE.componentObserver.notify('bge-file-upload-error', 'XHR Error');
		});
		xhr.open('POST', this.#url, true);
		xhr.send(body);
	}
}

/**
 * ファイルアップロード要素
 */
export default class FileUploader extends EditorComponent {
	/**
	 * アップロードをリクエストするAPIのURL
	 */
	uploadURL: string | null;

	/**
	 * コンストラクタ
	 * @param el コンポーネントの要素
	 * @param module コンポーネントが使用されるタイプモジュール
	 * @param editorDialog
	 */
	constructor(el: HTMLElement, editorDialog: TypeEditorDialog) {
		super(el, editorDialog);

		const container = document.createElement('div');
		container.className = 'bge-file-uploader-container';
		const drop = document.createElement('div');
		drop.className = 'bge-file-uploader-drop-area';
		el.before(container);
		container.append(drop);
		drop.append(el);

		el.addEventListener('change', () => {
			const files = (el as HTMLInputElement).files;
			if (files) {
				this.#upload(files);
			}
		});
		this.uploadURL = BgE.config.api?.fileUpload ?? null;
		const dialog = editorDialog.el;
		const { signal } = editorDialog;
		dialog.addEventListener(
			'dragenter',
			(event) => {
				dialog.classList.add('bge-state-drag');
				event.preventDefault();
			},
			{ signal },
		);
		dialog.addEventListener('dragover', (event) => event.preventDefault(), { signal });
		dialog.addEventListener(
			'drop',
			(event) => {
				event.preventDefault();
				dialog.classList.remove('bge-state-drag');
				if (event.dataTransfer) {
					this.#upload(event.dataTransfer.files);
				}
			},
			{ signal },
		);
		for (const type of ['dragend', 'mouseleave', 'mouseenter']) {
			dialog.addEventListener(type, () => dialog.classList.remove('bge-state-drag'), {
				signal,
			});
		}
	}

	async #sendFile(uploader: UploaderCore, file: File) {
		const { signal } = this.editorDialog;
		try {
			const token = await BgE.getCsrfToken('upload');
			if (!signal.aborted && this.node.isConnected) {
				uploader.send(file, token, signal);
			}
		} catch {
			if (!signal.aborted && this.node.isConnected) {
				BgE.componentObserver.notify('bge-file-upload-error', 'CSRF token error');
			}
		}
	}

	/**
	 * アップロードする
	 *
	 * 複数のファイルに対応可能だが、
	 * 受け取る側のシステムが未対応のため、ファイルの数だけリクエストして
	 * ファイルの数だけレスポンスをさばく必要がある
	 * @param files
	 */
	#upload(files: FileList) {
		if (this.uploadURL) {
			const name = this.node.getAttribute('name') || this.node.dataset.postName || '';
			const uploader = new UploaderCore(name, this.uploadURL);

			for (const file of files) {
				if (this._fileValidation(file)) {
					void this.#sendFile(uploader, file);
				}
			}
		} else {
			// eslint-disable-next-line no-console
			console.warn('アップロードAPIのパスが不明です。');
		}
	}

	/**
	 * アップロード前のファイルバリデーション
	 * @param file
	 */
	protected _fileValidation(file: File) {
		return !!file;
	}
}
