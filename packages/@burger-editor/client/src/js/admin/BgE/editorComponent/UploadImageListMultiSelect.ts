import type TypeEditorDialog from '../editorDialog/TypeEditorDialog.js';

import * as BgE from '../../BgE.js';

import UploadImageList from './UploadImageList.js';

/**
 * 複数選択対応のアップロード画像リスト要素
 */
export default class UploadImageListMultiSelect extends UploadImageList {
	/**
	 * コンストラクタ
	 * @param el コンポーネントの要素
	 * @param module コンポーネントが使用されるタイプモジュール
	 * @param editorDialog
	 */
	constructor(el: HTMLElement, editorDialog: TypeEditorDialog) {
		super(el, editorDialog);
	}

	/**
	 * ファイルクリック時の選択処理（単一選択のみ、パス設定を省略）
	 * @param e
	 * @param file
	 */
	protected override _fileClick(file: HTMLElement) {
		for (const item of this.node.querySelectorAll('.bg-upload-file.selected')) {
			item.classList.remove('selected');
		}
		file.classList.add('selected');
		BgE.componentObserver.notify('bge-file-select', {
			path: file.dataset.orgSrc ?? '',
			isEmpty: file.dataset.bgeEmpty === '1',
		});
	}

	protected override _fileDbClick(file: HTMLElement) {
		this._fileClick(file);
		BgE.componentObserver.notify('bge-multi-field-add', {
			path: file.dataset.orgSrc ?? '',
			isEmpty: file.dataset.bgeEmpty === '1',
		});
	}

	/**
	 * ファイルを選択する
	 * @param _
	 * @param __
	 * @param isEmpty
	 */
	protected override _select(_: string, __: number, isEmpty: boolean) {
		for (const input of this.editorDialog.el.querySelectorAll<HTMLInputElement>(
			'[name="bge-empty"]',
		)) {
			input.value = isEmpty ? '1' : '0';
		}
	}

	/**
	 * 初期化が終わったあとに処理を実行
	 */
	override async afterInit() {
		await super.afterInit();
		// 選択されている画像のあるページを最初に移動
		this._changePageTab(1);
		for (const item of this.node.querySelectorAll('.bg-upload-file.selected'))
			item.classList.remove('selected');
	}
}
