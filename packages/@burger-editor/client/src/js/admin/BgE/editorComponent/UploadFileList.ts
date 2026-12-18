import type TypeEditorDialog from '../editorDialog/TypeEditorDialog.js';
import type {
	IFileUploaderResponse,
	IUploadFileInfo,
	IPaginationInfo,
} from './FileUploader.js';

import * as BgE from '../../BgE.js';
import Util from '../Util.js';

import EditorComponent from './EditorComponent.js';

/**
 * アップロードファイルリスト要素
 */
export default class UploadFileList extends EditorComponent {
	/**
	 * 現在のページ番号
	 */
	currentPageNo = 1;
	/**
	 * ファイルリストを取得するリクエストURL
	 */
	listURL: string | null = BgE.config.api ? BgE.config.api.fileList : null;

	/**
	 * 最大ページ数
	 */
	pageMaxNumber = 0;
	/**
	 * ファイルリストの1ページの件数
	 */
	pageSplitCount = 10;

	/**
	 * 検索文字列
	 */
	searchWord = '';

	/** 一覧の取得中の要求。次の取得を始めるときに中断する（ダイアログを閉じたときは `editorDialog.signal` で中断する） */
	#listRequest?: AbortController;
	/**
	 * コンストラクタ
	 * @param el コンポーネントの要素
	 * @param editorDialog コンポーネントを含む編集ダイアログ
	 */
	constructor(el: HTMLElement, editorDialog: TypeEditorDialog) {
		super(el, editorDialog);
		BgE.componentObserver.on('bge-file-upload-complete', this.#uploadComplete, this);
		BgE.componentObserver.on('bge-file-listup', this.#listup, this);
		BgE.componentObserver.on('bge-file-delete-success', this.#deleteSuccess, this);
		const { signal } = editorDialog;
		editorDialog.el.addEventListener(
			'click',
			(event) => {
				const target = event.target as Element | null;
				const file = target?.closest<HTMLElement>('.bg-upload-file');
				const page = target?.closest<HTMLElement>(
					'[data-bge-pagelink], .page-ctrl button',
				);
				if (file && el.contains(file)) {
					event.preventDefault();
					event.stopPropagation();
					this._fileClick(file);
				} else if (page) {
					event.preventDefault();
					event.stopPropagation();
					const targetPage =
						Number(page.dataset.bgePagelink) ||
						this.currentPageNo + (Number(page.dataset.bgePageVector) || 0);
					void this.#loadList(this.searchWord, targetPage);
				}
			},
			{ signal },
		);
		el.addEventListener(
			'dblclick',
			(event) => {
				const file = (event.target as Element | null)?.closest<HTMLElement>(
					'.bg-upload-file',
				);
				if (file && el.contains(file)) {
					event.preventDefault();
					event.stopPropagation();
					this._fileDbClick(file);
				}
			},
			{ signal },
		);
	}

	/**
	 * ファイル削除後の処理
	 *
	 * オブザーバからファイル削除完了の通知を受けた時に
	 * リストを更新する
	 */
	#deleteSuccess() {
		// 表示ページ位置は維持して再読込
		void this.#loadList('', this.currentPageNo);
	}

	#generatePagination(currentPageNo: number) {
		const paginationHtml: string[] = [
			`
			<div
				class="pagination"
				data-bge-page-index="${currentPageNo - 1}"
				data-bge-page-last-index="${this.pageMaxNumber - currentPageNo}"
				data-bge-page-max="${this.pageMaxNumber}">`,
			`
			<div class="page-ctrl page-ctrl--prev"}>
				<button ${currentPageNo === 1 ? 'disabled' : ''} type="button" data-bge-page-vector="-1">前</button>
			</div>`,
			'<div class="page-numbers">',
		];
		for (let i = 1; i <= this.pageMaxNumber; i++) {
			paginationHtml.push(`
				<button
					type="button"
					class="number"
					data-bge-current="${+(currentPageNo === i)}"
					data-bge-page-dist="${Math.abs(currentPageNo - i)}"
					data-bge-pagelink="${i}"
					data-bge-page-index="${i - 1}"
					data-bge-page-last-index="${this.pageMaxNumber - i}"
				>
					${i}
				</button>`);
		}
		paginationHtml.push(
			'</div>',
			`
			<div class="page-ctrl page-ctrl--next">
				<button ${currentPageNo === this.pageMaxNumber ? 'disabled' : ''} type="button" data-bge-page-vector="1">次</button>
			</div>`,
			'</div>',
		);
		return paginationHtml.join('').replaceAll('\t', '');
	}

	/**
	 * ファイルリストを取得する
	 * @param searchWord オブザーバから通知された検索キーワード
	 */
	#listup(searchWord: string = '') {
		void this.#loadList(searchWord, 1);
	}

	/**
	 * リストをロードする
	 * @param filterWord フィルタリングキーワード
	 * @param targetPage 取得するページ番号（0：指定無し、1〜：該当ページ）
	 * @param selectedFilePath 選択済みファイルパス
	 */
	async #loadList(filterWord = '', targetPage = 0, selectedFilePath = '') {
		if (!this.listURL || !this.node.isConnected) {
			return;
		}
		this.#listRequest?.abort();
		const request = new AbortController();
		this.#listRequest = request;
		const signal = AbortSignal.any([request.signal, this.editorDialog.signal]);
		const selected =
			selectedFilePath ||
			this.editorDialog.el.querySelector<HTMLInputElement>('[name=bge-path]')?.value ||
			'';
		const url = new URL(this.listURL, document.baseURI);
		url.searchParams.set('word', filterWord);
		url.searchParams.set('page', String(targetPage));
		url.searchParams.set('selected', selected);
		try {
			const response = await window.fetch(url, {
				cache: 'no-store',
				signal,
			});
			if (!response.ok) {
				throw new Error(`HTTP ${response.status}`);
			}
			const result = (await response.json()) as IFileUploaderResponse;
			if (!signal.aborted && this.node.isConnected) {
				this.searchWord = filterWord;
				this.#render(result.data, result.pagination);
			}
		} catch (error) {
			if (!signal.aborted && this.node.isConnected) {
				console.warn('ファイル一覧の取得に失敗しました。', error);
			}
		}
	}

	/**
	 * 取得したリストを出力する
	 * @param fileList ファイル情報リスト
	 * @param paginationInfo ページネーション情報
	 */
	#render(fileList: IUploadFileInfo[], paginationInfo: IPaginationInfo) {
		// DOMをリセット
		this.node.replaceChildren();

		// ページング処理
		this.pageMaxNumber = paginationInfo.pageMaxNumber;
		// サーバーが返した値は HTML として解釈しない（ファイル名などにタグが含まれうる）
		const page = document.createElement('div');
		page.dataset.bgePage = String(paginationInfo.currentPageNumber);

		let selectedFileIndex: number = -1;

		for (const [i, fileInfo] of fileList.entries()) {
			const isEmpty =
				i === 0 &&
				(fileInfo.fileId === '' || fileInfo.fileid === '') &&
				fileInfo.size === 0;

			const isSelected = fileInfo.fileId === paginationInfo.selectedFileId;
			if (isSelected) {
				selectedFileIndex = i;
			}

			const file = document.createElement('div');
			file.className = isSelected ? 'bg-upload-file selected' : 'bg-upload-file';
			file.dataset.orgSrc = String(fileInfo.url);
			file.dataset.fileSize = String(fileInfo.size);
			file.dataset.bgeEmpty = isEmpty ? '1' : '0';

			const box = document.createElement('div');
			box.className = isEmpty ? 'file-box file-box--no-image' : 'file-box';
			box.dataset.orgSrc = String(fileInfo.url);

			const info = document.createElement('div');
			info.className = 'file-info';
			const row = (label: string, value: string, valueClass?: string) => {
				const p = document.createElement('p');
				const labelElement = document.createElement('span');
				labelElement.className = 'file-info__label';
				labelElement.textContent = label;
				p.append(labelElement);
				if (valueClass) {
					const valueElement = document.createElement('span');
					valueElement.className = valueClass;
					valueElement.textContent = value;
					p.append(valueElement);
				} else {
					p.append(value);
				}
				return p;
			};
			const name = row('名称', String(fileInfo.name), 'bg-upload-filename');
			name.querySelector<HTMLElement>('.bg-upload-filename')!.style.wordWrap =
				'break-word';
			info.append(
				row('ID', String(fileInfo.fileId ?? fileInfo.fileid), 'bg-upload-id'),
				name,
				row('更新', String(fileInfo.filetime)),
				row('サイズ', Util.formatByteSize(fileInfo.size)),
			);

			file.append(box, info);
			page.append(file);
		}

		this.node.replaceChildren(page);

		// 選択されている画像のページ
		const targetPage = Number(paginationInfo.currentPageNumber);

		// 画像を描画
		for (const box of this.node.querySelectorAll<HTMLElement>(
			'.file-box[data-org-src]:not(.file-box--no-image)',
		)) {
			box.style.backgroundImage = `url("${encodeURI(box.dataset.orgSrc ?? '')}")`;
		}

		// 選択済み画像があれば選択する
		if (selectedFileIndex >= 0) {
			const selectedFile = fileList[selectedFileIndex];
			if (selectedFile && selectedFile.url) {
				this._select(selectedFile.url, selectedFile.size || 0, false);
			}
		}

		// 選択されている画像のあるページに切り替え
		this._changePageTab(targetPage);
	}

	/**
	 * アップロード完了時の処理
	 *
	 * オブザーバからアップロード完了の通知を受けた時に
	 * リストにファイルを追加する
	 * @param resultData ファイルリスト取得APIのレスポンス
	 */
	#uploadComplete(resultData: IFileUploaderResponse) {
		const fileList = resultData.data;
		const pagination = resultData.pagination;

		// 直前のアップロードデータ
		let info = fileList[0];
		if (info?.fileId === '' && info?.size === 0) {
			info = fileList[1];
		}
		if (!info) {
			throw new Error('アップロード情報が不正です。');
		}

		// 結果を描画
		this.#render(fileList, pagination);
	}

	/**
	 * ページネーションのタブを切り替える
	 * @param pageNo ページ番号
	 * @param distPageNo
	 */
	protected _changePageTab(distPageNo: number) {
		const root = this.editorDialog.el;
		for (const item of root.querySelectorAll('.pagination')) item.remove();
		if (this.pageMaxNumber > 1) {
			this.node.insertAdjacentHTML('beforebegin', this.#generatePagination(distPageNo));
		}
		for (const link of root.querySelectorAll('[data-bge-pagelink] a')) {
			link.classList.toggle(
				'current',
				link.parentElement?.dataset.bgePagelink === String(distPageNo),
			);
		}
		for (const page of this.node.querySelectorAll<HTMLElement>('[data-bge-page]')) {
			page.hidden = page.dataset.bgePage !== String(distPageNo);
		}
		const selected = this.node.querySelector<HTMLElement>(
			'[data-bge-page]:not([hidden]) .bg-upload-file.selected',
		);
		if (selected) {
			this.node.scrollTop = 0;
			this.node.scrollTop =
				selected.getBoundingClientRect().top - this.node.getBoundingClientRect().top - 50;
		}
		this.currentPageNo = distPageNo;
	}

	/**
	 * ファイルをクリックしたときに、そのファイルを選び、`bge-file-select` を通知する。
	 * 継承したクラスで上書きできる
	 * @param file クリックされたファイルの要素（`.bg-upload-file`）
	 */
	protected _fileClick(file: HTMLElement) {
		const path = file.dataset.orgSrc ?? '';
		const fileSize = Number.parseInt(file.dataset.fileSize ?? '', 10) || 0;
		const isEmpty = file.dataset.bgeEmpty === '1';
		this._select(path, fileSize, isEmpty);
		for (const item of this.node.querySelectorAll('.bg-upload-file.selected')) {
			item.classList.remove('selected');
		}
		file.classList.add('selected');
		BgE.componentObserver.notify('bge-file-select', { path, isEmpty });
	}

	/**
	 * ファイルをダブルクリックしたときに、そのファイルを選んで編集ダイアログを完了する（`editorDialog.complete()`）。
	 * 継承したクラスで上書きできる
	 * @param file ダブルクリックされたファイルの要素（`.bg-upload-file`）
	 */
	protected _fileDbClick(file: HTMLElement) {
		this._fileClick(file);
		void this.editorDialog.complete();
	}

	/**
	 * ファイルを選択する
	 * @param path
	 * @param fileSize
	 * @param isEmpty
	 */
	protected _select(path: string, fileSize: number, isEmpty: boolean) {
		const values = {
			'bge-path': path,
			'bge-formated-size': Util.formatByteSize(fileSize),
			'bge-size': String(fileSize),
			'bge-empty': isEmpty ? '1' : '0',
		};
		for (const [name, value] of Object.entries(values)) {
			for (const input of this.editorDialog.el.querySelectorAll<HTMLInputElement>(
				`[name="${name}"]`,
			)) {
				input.value = value;
			}
		}
	}

	/**
	 * TypeEditorDialog側の初期値読込が終わるまで一定時間待機する
	 */
	protected async _waitEditorImported() {
		const maxWaitNumber = 10;
		const sleep = (ms = 20) => new Promise((resolve) => setTimeout(resolve, ms));
		const imported =
			this.editorDialog.el.querySelector<HTMLInputElement>('[name=bge-imported]');
		for (
			let i = 0;
			i < maxWaitNumber && imported && imported.value !== '1' && this.node.isConnected;
			i++
		) {
			await sleep();
		}
	}
	/**
	 * 初期化が終わったあとに処理を実行
	 */
	override async afterInit() {
		// ファイルリスト取得に必要な値を読み込むまで待機
		await this._waitEditorImported();

		// 画像をロードしてリストアップ
		await this.#loadList('');
	}
}
