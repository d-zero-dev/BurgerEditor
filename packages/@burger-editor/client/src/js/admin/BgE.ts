/**
 * エディタ全体のグルーコード。
 * 各クラスの初期化順序制御・共有状態の保持・Addon init.js からのアクセスポイント。
 * window.BgE として公開され、Addon 側の `BgE.registerTypeModule()` 呼び出しを受ける。
 *
 * 設定は PHP が `<script type="application/json">` で HTML に埋め込み、
 * getSettings() で同期的にパースする（Ajax 不要で DOM Ready 直後に初期化完了できる）。
 * @module
 */
import type { IBurgerTypeModuleConstructorOption } from './BgE/BurgerTypeModule.js';
import type ContentArea from './BgE/ContentArea.js';

import semver from 'semver';

import BurgerTypeModule from './BgE/BurgerTypeModule.js';
import DraftContentArea from './BgE/DraftContentArea.js';
import InsertionPoint from './BgE/InsertionPoint.js';
import MainContentArea from './BgE/MainContentArea.js';
import ComponentObserver from './BgE/editorComponent/ComponentObserver.js';
import FileUploadMessenger from './BgE/editorComponent/FileUploadMessenger.js';
import FileUploader from './BgE/editorComponent/FileUploader.js';
import ImageUploader from './BgE/editorComponent/ImageUploader.js';
import MultiFieldSelection from './BgE/editorComponent/MultiFieldSelection.js';
import MultiFieldSelector from './BgE/editorComponent/MultiFieldSelector.js';
import UploadFileDeleter from './BgE/editorComponent/UploadFileDeleter.js';
import UploadFileList from './BgE/editorComponent/UploadFileList.js';
import UploadFileSearchButton from './BgE/editorComponent/UploadFileSearchButton.js';
import UploadFileSearchForm from './BgE/editorComponent/UploadFileSearchForm.js';
import UploadImageDeleter from './BgE/editorComponent/UploadImageDeleter.js';
import UploadImageList from './BgE/editorComponent/UploadImageList.js';
import UploadImageListMultiSelect from './BgE/editorComponent/UploadImageListMultiSelect.js';
import BlockConfigDialog from './BgE/editorDialog/BlockConfigDialog.js';
import BlockListDialog from './BgE/editorDialog/BlockListDialog.js';
import TypeEditorDialog from './BgE/editorDialog/TypeEditorDialog.js';
import BurgerEditor from './BurgerEditor.js';

/**
 * `@burger-editor/client` の版数（`package.json` の `version`）。
 * baserCMS プラグインの版数とは一致せず、`3.5.0-alpha.3` のようなプレリリース表記を含みうる
 */
export const version = __BGE_VERSION__;

/**
 * frozen-patty が data-bge 属性から抽出する値のプリミティブ型。
 * typeConvert オプションにより string 以外にも変換される。
 */
export type IBurgerTypeContentDatum = string | number | boolean | null | undefined;

/**
 * 1つのタイプが保持する全データの KV マップ。
 * キー名は data-bge 属性の定義名に対応。配列値は data-bge-list 内のリスト要素から生成。
 */
export interface IBurgerTypeContentData {
	[key: string]: IBurgerTypeContentDatum | IBurgerTypeContentDatum[];
}

/**
 * フォーム要素から抽出した中間表現。
 * Util.dataOptimize() で同名キーの isArray=true な値を配列にまとめて IBurgerTypeContentData にする。
 */
export interface IBurgerTypeContentRawMataDatum {
	key: keyof IBurgerTypeContentData;
	datum: IBurgerTypeContentDatum;
	isArray: boolean;
}

/**
 * 設定情報のインターフェイス
 */
export interface IBurgerEdintorConfig {
	cmsVersion?: string;
	api?: IBurgerEdintorConfigAPIs;
	utility?: IBurgerEdintorConfigUtility;
	blockClassOption?: Record<string, Record<string, string>>;
	ckeditorConfig?: Record<string, Record<string, unknown>>;

	/**
	 * タイプのバージョンリスト
	 */
	types?: {
		[typeName: string]: {
			version: string;
			tmpl: string;
		};
	};
	flag?: IBurgerEditorConfigFlag;

	/**
	 * `Config/setting.php`ファイルの`"Bge"`の情報
	 */
	setting?: {
		fileShare: boolean;
		autoWrapper: boolean;
		wrapperClass?: string;
		defaultImagePopup: boolean;
		publishTimer: boolean;
		noResizeExtension: string[];
		uploadImageSize: {
			imgSizeWidthMax: number;
			imgSizeWidthDefault: number;
			imgSizeWidthSmall: number;
		};
		uploadImageDataSize: number;
	};
}

export interface IBurgerEdintorConfigAPIs {
	/**
	 * 画像タイプで取得する画像リストのリクエストURL
	 */
	imgList: string;

	/**
	 * 画像タイプでアップロードする際のリクエストURL
	 */
	imgUpload: string;

	/**
	 * 画像タイプで削除する際のリクエストURL
	 */
	imgDelete: string;

	/**
	 * ファイルアップロードタイプで取得するファイルリストのリクエストURL
	 */
	fileList: string;

	/**
	 * ファイルアップロードタイプでアップロードする際のリクエストURL
	 */
	fileUpload: string;

	/**
	 * ファイルアップロードタイプで削除する際のリクエストURL
	 */
	fileDelete: string;
}

export interface IBurgerEdintorConfigUtility {
	/**
	 * GoogleMaps APIキー
	 */
	googleMapsApiKey: string;

	/**
	 * CKEditorで使用するCSSファイルのリスト
	 *
	 */
	cssList: string[];

	/**
	 * 本稿のフィールド要素のid
	 */
	mainFieldId: string | null;

	/**
	 * 下書きのフィールド要素のid
	 */
	draftFieldId: string | null;
}

/**
 * 設定情報機能有効フラグのインターフェイス
 */
export interface IBurgerEditorConfigFlag {
	proposal?: { [flagName: string]: boolean };
}

/**
 * エディタのグローバル状態。
 * アニメーション中の操作衝突を防ぐ排他制御フラグを保持する。
 */
export interface IEditorStatus {
	/**
	 * true の間はブロック操作（移動・削除・挿入）を受け付けない。
	 * アニメーション開始時に true、完了コールバックで false に戻す。
	 */
	isProcessed: boolean;
}

/**
 * ブロックコピー用 sessionStorage キー。
 * タブ間共有不要・ブラウザ終了時に消えるべき一時データのため sessionStorage を使用。
 */
export const STORAGE_KEY_OF_COPIED_BLOCK = 'bge-copied-block';

/**
 * ユーザー入力 ID に付与するプレフィックス。他システムの ID との衝突を防ぐ。
 */
export const BLOCK_ID_PREFIX = 'bge-';

/**
 * コアオブジェクト
 */
export const editor = new BurgerEditor();

/**
 * 設定情報
 */
export const config: IBurgerEdintorConfig = {};

/**
 * エディタの状態
 */
export const editorStatus: IEditorStatus = {
	isProcessed: false,
};

/**
 * 現在アクティブな編集領域（本稿 or 下書き）。`init()`の後に有効で、下書きが無い編集画面では常に本稿
 */
export let currentContentArea: ContentArea;

/**
 * 追加するブロックを選択するダイアログ
 */
export let blockListDialog: BlockListDialog;

/**
 * ブロック編集ダイアログ
 */
export let blockConfigDialog: BlockConfigDialog;

/**
 * タイプ編集ダイアログ
 */
export let typeEditorDialog: TypeEditorDialog;

/**
 * コンポーネントオブザーバ
 */
export let componentObserver: ComponentObserver;

/**
 * 本稿／下書きのタブとコピーのボタンに付けるイベントの名前空間。再初期化のときにまとめて解除する。
 */
let draftEvents: AbortController | undefined;

/**
 * タイプモジュールコレクション
 *
 */
export const modules: { [typeName: string]: BurgerTypeModule } = {};

/**
 * GoogleMaps APIキー
 * @deprecated
 */
export let googleMapsApiKey: string;

/**
 * CKEditorで使用するCSSファイルのリスト
 *
 * カンマ区切りの文字列
 * @deprecated
 */
export let cssListForCKEditor: string;

/**
 * 全ブロックテンプレートを格納する隠し要素（#DefaultBlock）。
 * PHP が初回ロード時にレンダリングし、ブロック追加時に clone() して使う。
 * サーバーへの都度リクエストが不要になる。
 */
export let originalBlockElementContainer: HTMLElement | null;

/**
 * ブロックを追加する対象の要素
 */
export let insertionPoint: InsertionPoint;

/**
 * data-bge-class 属性の文字列からコンストラクタを引くためのマップ。
 * TypeEditorDialog がダイアログ描画時にこのマップで自動インスタンス化する。
 */
export const editorComponent = {
	FileUploader,
	FileUploadMessenger,
	ImageUploader,
	MultiFieldSelection,
	MultiFieldSelector,
	UploadFileDeleter,
	UploadFileList,
	UploadFileSearchButton,
	UploadFileSearchForm,
	UploadImageDeleter,
	UploadImageList,
	UploadImageListMultiSelect,
};

/**
 * タイプ編集フォームのテンプレートを格納する隠し要素（#InputArea）。
 * TypeEditorDialog が開く度に clone して使い捨てる。
 */
let originalTypeEditorElementContainer: HTMLElement | null;

/**
 * 管理画面上のコンテンツの出力結果および編集可能領域（本稿）
 */
let mainContentArea: MainContentArea;

/**
 * 管理画面上のコンテンツの出力結果および編集可能領域（下書き）
 *
 * 下書きがない場合もある
 */
let draftContentArea: DraftContentArea | null = null;

/** ホストの管理画面が初期化前に供給する処理。 */
export interface EditorHooks {
	/** トークンの不要な操作は undefined。取得できない場合は Promise を reject する。 */
	getCsrfToken?: (operation: 'upload' | 'delete') => Promise<string | undefined>;
	/** 本稿・下書きの選択状態を初期化時と切り替え時に通知する。 */
	onContentAreaChange?: (mode: 'publish' | 'draft') => void;
}

let editorHooks: EditorHooks = {};

/**
 *
 * @param hooks
 */
export function registerHooks(hooks: EditorHooks): void {
	editorHooks = hooks;
}

/**
 *
 * @param operation
 */
export async function getCsrfToken(operation: 'upload' | 'delete') {
	return editorHooks.getCsrfToken?.(operation);
}

/**
 *
 */
export function getCurrentContent(): string {
	return currentContentArea.getContentsAsString();
}

/** 設定と編集画面を初期化する。 */
export function init() {
	blockListDialog?.destroy();
	blockConfigDialog?.destroy();
	typeEditorDialog?.destroy();
	getSettings();
	mainToDraftInit();
}

/**
 * タイプモジュールを登録する。Addon/type/{name}/init.js から呼ばれる唯一の公開 API。
 * Addon 側はこの関数を通じてライフサイクルフック（open, change, migrate 等）を注入する。
 * @param name タイプ名
 * @param option タイプ編集時のイベント処理などを登録する
 */
export function registerTypeModule(
	name: string,
	option: IBurgerTypeModuleConstructorOption = {},
) {
	if (name in modules) {
		// eslint-disable-next-line no-console
		console.warn(`"${name}" is already exists.`);
		return;
	}

	modules[name] = new BurgerTypeModule(option);
}

/**
 * 指定のタイプのテンプレートHTMLを取得する
 * @param typeName
 */
export function getTypeEditorTemplate(typeName: string) {
	return originalTypeEditorElementContainer
		?.getElementsByClassName(`Type${typeName}`)[0]
		?.cloneNode(true);
}

/**
 * DOM の内容を hidden input と sessionStorage に書き戻す。DB 送信はしない。
 * 全編集操作の度に呼ばれ、ブラウザクラッシュ時の復元データを常に最新に保つ。
 */
export function save() {
	mainContentArea.save();
	if (draftContentArea) {
		draftContentArea.save();
	}

	// eslint-disable-next-line no-console
	console.info('save to input element for storage.');
}

/**
 * ストレージにブロックを保存する
 * @param html HTML文字列
 */
export function copyBlock(html: string) {
	sessionStorage.setItem(STORAGE_KEY_OF_COPIED_BLOCK, html);
}

/**
 * ストレージに保存してあるブロックを参照する
 * @returns HTML文字列
 */
export function getCopiedBlock(): string | null {
	return sessionStorage.getItem(STORAGE_KEY_OF_COPIED_BLOCK);
}

/**
 * semver のバージョン比較ユーティリティ。Addon 側にも BgE.versionCheck として公開。
 */
export const versionCheck = {
	/**
	 * v1 < v2
	 * @param v1
	 * @param v2
	 * @param loose
	 */
	lt(v1: string, v2: string, loose?: boolean) {
		return semver.lt(v1, v2, loose);
	},

	/**
	 * v1 > v2
	 * @param v1
	 * @param v2
	 * @param loose
	 */
	gt(v1: string, v2: string, loose?: boolean) {
		return semver.gt(v1, v2, loose);
	},

	/**
	 * v1 <= v2
	 * @param v1
	 * @param v2
	 * @param loose
	 */
	lte(v1: string, v2: string, loose?: boolean) {
		return semver.lte(v1, v2, loose);
	},

	/**
	 * v1 >= v2
	 * @param v1
	 * @param v2
	 * @param loose
	 */
	gte(v1: string, v2: string, loose?: boolean) {
		return semver.gte(v1, v2, loose);
	},
};

/**
 * PHP が HTML に埋め込んだ JSON 設定をパースし、テンプレート要素・ContentArea（現在の編集領域を本稿に初期化）・ダイアログを構築する。
 * 非同期処理なしで初期化を完了させるため、Ajax ではなく HTML 埋め込み方式を採用。
 */
function getSettings() {
	parseConfig(document.getElementById('bge-config') as HTMLScriptElement);

	const mainContentStorageId = config.utility ? config.utility.mainFieldId || '' : '';
	const draftContentStorageId = config.utility ? config.utility.draftFieldId : null;

	originalBlockElementContainer = document.getElementById('DefaultBlock');
	originalTypeEditorElementContainer = document.getElementById('InputArea');

	cssListForCKEditor = config.utility ? config.utility.cssList.join(',') : '';
	googleMapsApiKey = config.utility ? config.utility.googleMapsApiKey : '';

	// CMSのバージョンの確認
	const _cmsVersion = config.cmsVersion || '';
	if (semver.valid(_cmsVersion)) {
		config.cmsVersion = semver.clean(_cmsVersion) || '';
	} else {
		// eslint-disable-next-line regexp/optimal-quantifier-concatenation
		const semCMSVersion = _cmsVersion.replace(/^(\d+\.\d+\.\d+).*/, '$1');
		if (semCMSVersion === _cmsVersion) {
			throw new Error(
				`baserCMSのバージョン情報が不正です。「${_cmsVersion}」はセマンティック バージョニング 2.0.0の仕様に従っていません。`,
			);
		} else {
			// eslint-disable-next-line no-console
			console.warn(
				`baserCMSのバージョン情報が不正です。「${_cmsVersion}」はセマンティック バージョニング 2.0.0の仕様に従っていません。${semCMSVersion}として解釈します。`,
			);
			config.cmsVersion = semCMSVersion;
		}
	}

	componentObserver = new ComponentObserver();

	insertionPoint = new InsertionPoint();
	mainContentArea = new MainContentArea(
		document.getElementById('ValueArea'),
		document.getElementById(mainContentStorageId) as HTMLInputElement,
	);
	// 下書きが無い編集画面では、本稿／下書きのタブ切替（mainToDraftInit）が無いので、ここで初期化する。
	// 下書きがあるときも、タブ切替が代入し直すまでの間は本稿が現在の領域
	currentContentArea = mainContentArea;
	// 再初期化のときに、前の画面の下書きの領域を残さない
	draftContentArea = null;
	if (draftContentStorageId) {
		draftContentArea = new DraftContentArea(
			document.getElementById('DraftArea'),
			document.getElementById(draftContentStorageId) as HTMLInputElement,
		);
	}

	blockListDialog = new BlockListDialog(document.getElementById('PanelArea'));
	blockConfigDialog = new BlockConfigDialog(document.getElementById('BgBlockConfigArea'));
	typeEditorDialog = new TypeEditorDialog(document.getElementById('ContentsEditArea'));
}

/**
 * script 要素内の JSON テキストをパースして config に反映する
 * @param scriptElement 設定 JSON を含む script 要素
 */
function parseConfig(scriptElement: HTMLScriptElement) {
	if (scriptElement) {
		const json = scriptElement.textContent ?? '';
		try {
			const parsedJSON = JSON.parse(json);
			Object.assign(config, parsedJSON);
			// eslint-disable-next-line no-console
			console.info('success: Configuration JSON is parsed.');
		} catch {
			// eslint-disable-next-line no-console
			console.warn('parse error: Configuration JSON.');
		}
	}
}

/**
 * 本稿/下書きタブ切替と相互コピー機能の初期化。
 * baserCMS の公開/下書き2面構成に対応し、それぞれ独立した ContentArea を切り替える。
 * Alt+ダブルクリックでソース表示モードに切り替わる隠し機能あり。
 */
function mainToDraftInit() {
	draftEvents?.abort();
	draftEvents = new AbortController();
	const { signal } = draftEvents;
	const mainTab = document.getElementById('CbeHonkouBtn');
	const draftTab = document.getElementById('CbeSoukouBtn');
	const copyToDraft = document.getElementById('CbeHonkouCopyBtn');
	const copyToMain = document.getElementById('CbeSoukouCopyBtn');
	const draft = draftContentArea;
	if (!draft) {
		editorHooks.onContentAreaChange?.('publish');
		return;
	}

	/**
	 *
	 * @param tab
	 * @param copy
	 * @param isDraft
	 */
	function switchArea(
		tab: HTMLElement | null,
		copy: HTMLElement | null,
		isDraft: boolean,
	) {
		const active = isDraft ? draft! : mainContentArea;
		const inactive = isDraft ? mainContentArea : draft!;
		active.show();
		inactive.hide();
		for (const selected of tab?.closest('.draft-btn')?.querySelectorAll('.on') ?? []) {
			selected.classList.remove('on');
		}
		tab?.classList.add('on');
		copy?.classList.add('on');
		currentContentArea = active;
		active.update();
		active.check();
		editorHooks.onContentAreaChange?.(isDraft ? 'draft' : 'publish');
	}

	mainTab?.addEventListener('click', () => switchArea(mainTab, copyToDraft, false), {
		signal,
	});
	draftTab?.addEventListener('click', () => switchArea(draftTab, copyToMain, true), {
		signal,
	});
	copyToMain?.addEventListener(
		'click',
		() => {
			if (
				mainContentArea.isEmpty() ||
				draft.isSame(mainContentArea) ||
				confirm('下書き内容を本稿へ上書きしてもよろしいですか？')
			) {
				draft.copyTo(mainContentArea);
				mainTab?.click();
			}
		},
		{ signal },
	);
	copyToDraft?.addEventListener(
		'click',
		() => {
			if (
				draft.isEmpty() ||
				mainContentArea.isSame(draft) ||
				confirm('本稿の内容を下書きへコピーしてもよろしいですか？')
			) {
				mainContentArea.copyTo(draft);
				draftTab?.click();
			}
		},
		{ signal },
	);
	for (const tab of [mainTab, draftTab]) {
		tab?.addEventListener(
			'dblclick',
			(event) => {
				if (!event.altKey || !tab.classList.contains('on')) {
					return;
				}
				tab.click();
				currentContentArea.toggleDisplayMode();
				for (const span of tab.querySelectorAll('span')) {
					span.remove();
				}
				if (!currentContentArea.isVisualMode) {
					const label = document.createElement('span');
					label.textContent = 'ソース表示';
					tab.append(label);
				}
			},
			{ signal },
		);
	}
	switchArea(mainTab, copyToDraft, false);
}

export { default as Util } from './BgE/Util.js';
