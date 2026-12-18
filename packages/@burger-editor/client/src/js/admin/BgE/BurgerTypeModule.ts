import type * as BgE from '../BgE.js';
import type BurgerType from './BurgerType.js';
import type TypeEditorDialog from './editorDialog/TypeEditorDialog.js';

/**
 * Addon/type/{name}/init.js から registerTypeModule() に渡すオプション。
 * タイプ固有のライフサイクルフック（ダイアログ開閉・データ変換・マイグレーション）を定義する。
 * すべてのフックはオプショナルで、未定義なら何もしない。
 * @example
 * ```js
 * BgE.registerTypeModule('Image', {
 * 	open(editorDialog, type) {
 * 		editorDialog.el.querySelector('[name="bge-imported"]').value = '1';
 * 	},
 * 	change(values, type) {
 * 		if (!values.popup) {
 * 			type.el.querySelector('a')?.removeAttribute('href');
 * 		}
 * 	},
 * });
 * ```
 */
export interface IBurgerTypeModuleConstructorOption {
	/**
	 * モジュール間で共通で使用するデータ。`BurgerTypeModule.getData()` で参照する
	 */
	data?: { [customProperty: string]: unknown };

	/**
	 * 編集フォームの `data-bge-event` 属性から呼ぶ関数。キーが関数名になる
	 * （{@link IBurgerTypeModuleConstructorOptionCustomFunctions}）
	 */
	customFunctions?: IBurgerTypeModuleConstructorOptionCustomFunctions;

	/**
	 * 編集ダイアログを開いた際にコンテンツのデータが編集ダイアログに反映される前に呼び出される
	 * @param editorDialog 編集ダイアログ。フォームの要素は `editorDialog.el`
	 * @param type 対象のタイプ
	 * @param data これから編集フォームに入れる、タイプの現在のデータ（`type.export()` の結果）。
	 * 編集ダイアログが開くときは常に渡る。このオブジェクトがそのままフォームに入るので、書き換えるとフォームの値も変わる
	 */
	beforeOpen?(
		editorDialog: TypeEditorDialog,
		type: BurgerType,
		data?: BgE.IBurgerTypeContentData,
	): void;

	/**
	 * 編集ダイアログを開いた際に呼び出される
	 * @param editorDialog 編集ダイアログ
	 * @param type 対象のタイプ
	 */
	open?(editorDialog: TypeEditorDialog, type: BurgerType): void;

	/**
	 * 編集ダイアログを保存する際に編集要素からデータを取得する前に呼び出される
	 * @param editorDialog 編集ダイアログ
	 * @param type 対象のタイプ
	 */
	beforeExtract?(editorDialog: TypeEditorDialog, type: BurgerType): void;

	/**
	 * 編集ダイアログを保存してコンテンツにデータが反映される前に呼び出される
	 * @param newValues 新しい入力データ
	 * @param type 対象のタイプ
	 */
	beforeChange?(
		newValues: BgE.IBurgerTypeContentData,
		type: BurgerType,
	): Promise<void> | void;

	/**
	 * 編集ダイアログを保存してコンテンツにデータが反映された際に呼び出される
	 * @param values 新しい入力データ
	 * @param type 対象のタイプ
	 */
	change?(values: BgE.IBurgerTypeContentData, type: BurgerType): Promise<void> | void;

	/**
	 * 保存済みのタイプの版（`data-bgt-ver`）が今のテンプレートより古いとき、テンプレートを差し替える前に呼び出される。
	 * 返したデータが、新しいテンプレートの既定値に上書きして入れられる
	 * @param type 古い版のままのタイプ
	 * @returns 新しいテンプレートに入れるデータ。省略したときは `type.export()` の結果を使う
	 */
	migrate?(type: BurgerType): BgE.IBurgerTypeContentData;

	/**
	 * 古い版のタイプに、新しいテンプレートでデータを入れた直後に呼び出される。
	 * `migrate` ではデータで表せない、要素の書き換えに使う
	 * @param data 入れたデータ
	 * @param type 新しいテンプレートになったタイプ。要素は `type.el`
	 */
	migrateElement?(
		data: BgE.IBurgerTypeContentData,
		type: BurgerType,
	): Promise<void> | void;

	/**
	 * ブロックの一覧から新しいブロックを追加するときに呼び出され、このタイプが使えないときの理由を返す。
	 * コピーしたブロックを貼り付けるときは呼ばれない。
	 * 空でない文字列を返すと、そのブロックは追加されず、文字列が `alert()` で表示される
	 * @param type 追加しようとしているブロックの中のタイプ
	 * @returns 使えない理由。使えるときは空文字列
	 */
	isDisable?(type: BurgerType): string;
}

/**
 * タイプモジュールで定義されるカスタム関数。
 *
 * 編集フォームの要素に `data-bge-event="<イベント名>:<関数名>"` を書くと、その要素でイベントが起きたときに
 * 呼ばれる。`click` は `:<関数名>` と省略できる。コロンの無い `data-bge-event="<名前>"` は、
 * その名前のイベントで同じ名前の関数を呼ぶ（`click` にはならない）。`this` は `data-bge-event` を持つ要素。
 * 第 1 引数は標準の `Event` で、`e.currentTarget` はフォームの要素（`editorDialog.el`、`#ContentsEditArea`）に
 * なる（イベントを要素ごとではなく、フォームでまとめて受けるため）。`data-bge-event` の要素は `this` で参照する
 * （入れ子の `data-bge-event` で外側の関数が呼ばれたとき、`e.target.closest(...)` は内側の要素を返す）。
 * フォームの要素まで届くネイティブのイベントでだけ呼ばれる。jQuery の `trigger()` では呼ばれないので、
 * `el.dispatchEvent(new Event('<名前>', { bubbles: true }))` で起こす。`focus`・`blur`・`mouseenter`・
 * `mouseleave` のようなバブリングしないイベントでは呼ばれないので、`focusin`・`focusout`・`mouseover`・
 * `mouseout` を使う。
 * `false` を返すと `preventDefault()` と `stopPropagation()` が呼ばれ、外側の `data-bge-event` には伝わらない。
 * `BurgerTypeModule.fire()` から呼んだときは、`this` はタイプモジュールで、第 1 引数は関数名を
 * イベント名にした `cancelable` な `Event` になる
 * @example
 * ```js
 * BgE.registerTypeModule('Table', {
 * 	customFunctions: {
 * 		addRow(e, editorDialog, type, module) {
 * 			const row = this.closest('tr');
 * 			row.after(row.cloneNode(true));
 * 			return false;
 * 		},
 * 	},
 * });
 * // 編集フォーム: <button type="button" data-bge-event="click:addRow">行を追加</button>
 * ```
 */
export interface IBurgerTypeModuleConstructorOptionCustomFunctions {
	[funcName: string]: (
		this: HTMLElement | BurgerTypeModule,
		e: Event,
		editorDialog: TypeEditorDialog,
		type: BurgerType,
		module: BurgerTypeModule,
		...args: unknown[]
	) => unknown;
}

/**
 * タイプ固有のライフサイクルフックとカスタム関数を保持するコンテナ。
 * Addon 側が registerTypeModule() で注入したコールバックを、
 * TypeEditorDialog や BurgerType から間接的に呼び出す仲介役。
 */
export default class BurgerTypeModule {
	/**
	 * カスタム関数
	 */
	customFunctions: IBurgerTypeModuleConstructorOptionCustomFunctions = {};

	/**
	 * 編集ダイアログを保存してコンテンツにデータが反映される前に呼び出される
	 * @param newValues 新しい入力データ
	 * @param type 対象のタイプ
	 */
	#beforeChange?: (
		newValues: BgE.IBurgerTypeContentData,
		type: BurgerType,
	) => Promise<void> | void;
	/**
	 * 編集ダイアログを保存する際に編集要素からデータを取得する前に呼び出される
	 * @param editorDialog 編集ダイアログ
	 * @param type 対象のタイプ
	 */
	#beforeExtract?: (editorDialog: TypeEditorDialog, type: BurgerType) => void;
	/**
	 * 編集ダイアログを開いた際にコンテンツのデータが編集ダイアログに反映される前に呼び出される
	 * @param editorDialog 編集ダイアログ
	 * @param type 対象のタイプ
	 * @param data これから編集フォームに入れるデータ
	 */
	#beforeOpen?: (
		editorDialog: TypeEditorDialog,
		type: BurgerType,
		data?: BgE.IBurgerTypeContentData,
	) => void;

	/**
	 * 編集ダイアログを保存してコンテンツにデータが反映された際に呼び出される
	 * @param values 新しい入力データ
	 * @param type 対象のタイプ
	 */
	#change?: (
		values: BgE.IBurgerTypeContentData,
		type: BurgerType,
	) => Promise<void> | void;
	/**
	 * カスタムデータ
	 */
	#data: { [customProperty: string]: unknown } | null = null;
	/**
	 * タイプが使えないときの理由を返す（{@link IBurgerTypeModuleConstructorOption.isDisable}）
	 */
	#isDisable?: (type: BurgerType) => string;
	/**
	 * 古い版のタイプから、新しいテンプレートに入れるデータを作る（{@link IBurgerTypeModuleConstructorOption.migrate}）
	 */
	#migrate?: (type: BurgerType) => BgE.IBurgerTypeContentData;
	/**
	 * 古い版のタイプの要素を書き換える（{@link IBurgerTypeModuleConstructorOption.migrateElement}）
	 */
	#migrateElement?: (
		data: BgE.IBurgerTypeContentData,
		type: BurgerType,
	) => Promise<void> | void;
	/**
	 * 編集ダイアログを開いた際に呼び出される
	 * @param editorDialog 編集ダイアログ
	 * @param type 対象のタイプ
	 */
	#open?: (editorDialog: TypeEditorDialog, type: BurgerType) => void;

	/**
	 * コンストラクタ
	 * @param option タイプモジュール生成オプション
	 */
	constructor(option: IBurgerTypeModuleConstructorOption = {}) {
		if (option.beforeOpen) {
			this.#beforeOpen = option.beforeOpen;
		}
		if (option.open) {
			this.#open = option.open;
		}
		if (option.beforeExtract) {
			this.#beforeExtract = option.beforeExtract;
		}
		if (option.beforeChange) {
			this.#beforeChange = option.beforeChange;
		}
		if (option.change) {
			this.#change = option.change;
		}
		if (option.migrate) {
			this.#migrate = option.migrate;
		}
		if (option.migrateElement) {
			this.#migrateElement = option.migrateElement;
		}
		if (option.isDisable) {
			this.#isDisable = option.isDisable;
		}
		this.customFunctions = option.customFunctions || {};
		this.#data = option.data || null;
	}

	/**
	 * 編集ダイアログを保存してコンテンツにデータが反映される前に呼び出されるコールバックを実行する
	 *
	 * コールバックが登録されていない場合はなにもしない
	 * @param newValues 新しい入力データ
	 * @param type 対象のタイプ
	 */
	async beforeChange(newValues: BgE.IBurgerTypeContentData, type: BurgerType) {
		if (this.#beforeChange) {
			await this.#beforeChange(newValues, type);
		}
	}

	/**
	 * 編集ダイアログを保存する際に編集要素からデータを取得する前に呼び出される
	 *
	 * コールバックが登録されていない場合はなにもしない
	 * @param editorDialog 編集ダイアログ
	 * @param type 対象のタイプ
	 */
	beforeExtract(editorDialog: TypeEditorDialog, type: BurgerType) {
		if (this.#beforeExtract) {
			this.#beforeExtract(editorDialog, type);
		}
	}

	/**
	 * 編集ダイアログを開いた際にコンテンツのデータが編集ダイアログに反映される前に呼び出されるコールバックを実行する
	 *
	 * コールバックが登録されていない場合はなにもしない
	 * @param editorDialog 編集ダイアログ
	 * @param type 対象のタイプ
	 * @param data これから編集フォームに入れるデータ。書き換えるとフォームの値も変わる
	 */
	beforeOpen(
		editorDialog: TypeEditorDialog,
		type: BurgerType,
		data?: BgE.IBurgerTypeContentData,
	) {
		if (this.#beforeOpen) {
			this.#beforeOpen(editorDialog, type, data);
		}
	}

	/**
	 * 編集ダイアログを保存してコンテンツにデータが反映された際に呼び出されるコールバックを実行する
	 *
	 * コールバックが登録されていない場合はなにもしない
	 * @param values 新しい入力データ
	 * @param type 対象のタイプ
	 */
	async change(values: BgE.IBurgerTypeContentData, type: BurgerType) {
		if (this.#change) {
			await this.#change(values, type);
		}
	}

	/**
	 * カスタム関数を名前で呼ぶ。`data-bge-event` を経ずに、Addon の処理から呼ぶのに使う。
	 * `this` はこのタイプモジュール、第 1 引数は `customFunctionName` をイベント名にした `cancelable` な `Event`
	 * @param customFunctionName 呼ぶカスタム関数の名前
	 * @param editorDialog 編集ダイアログ
	 * @param type 対象のタイプ
	 * @param module カスタム関数に渡すタイプモジュール
	 * @param {...unknown[]} args カスタム関数に続けて渡す引数
	 * @returns カスタム関数の戻り値。その名前の関数が無ければ `undefined`
	 * @example
	 * ```js
	 * module.fire('addRow', editorDialog, type, module);
	 * ```
	 */
	fire(
		customFunctionName: string,
		editorDialog: TypeEditorDialog,
		type: BurgerType,
		module: BurgerTypeModule,
		...args: unknown[]
	) {
		const e = new Event(customFunctionName, { cancelable: true });
		if (customFunctionName in this.customFunctions) {
			return this.customFunctions[customFunctionName]?.call(
				this,
				e,
				editorDialog,
				type,
				module,
				...args,
			);
		}
		return;
	}

	/**
	 * `registerTypeModule()` のオプションの `data` から値を参照する
	 * @param customProperty `data` のキー
	 * @returns その値。キーが無ければ `undefined`
	 * @example
	 * ```js
	 * BgE.registerTypeModule('Sample', { data: { limit: 3 } });
	 * BgE.modules.Sample.getData('limit'); // 3
	 * ```
	 */
	getData(customProperty: string) {
		if (this.#data && customProperty in this.#data) {
			return this.#data[customProperty];
		}
		return;
	}

	/**
	 * 登録された `isDisable` を呼び、タイプが使えないときの理由を返す
	 * @param type 対象のタイプ
	 * @returns 使えない理由。使えるときと、`isDisable` が登録されていないときは空文字列
	 * @example
	 * ```js
	 * const message = module.isDisable(type);
	 * ```
	 */
	isDisable(type: BurgerType) {
		if (this.#isDisable) {
			return this.#isDisable(type);
		}
		return '';
	}

	/**
	 * 登録された `migrate` を呼び、古い版のタイプから新しいテンプレートに入れるデータを作る
	 * @param type 古い版のままのタイプ
	 * @returns 新しいテンプレートに入れるデータ。`migrate` が登録されていなければ `type.export()` の結果
	 * @example
	 * ```js
	 * const data = module.migrate(type);
	 * ```
	 */
	migrate(type: BurgerType): BgE.IBurgerTypeContentData {
		return this.#migrate ? this.#migrate(type) : type.export();
	}

	/**
	 * 登録された `migrateElement` を呼ぶ。登録されていなければ何もしない
	 * @param data 新しいテンプレートに入れたデータ
	 * @param type 新しいテンプレートになったタイプ
	 * @example
	 * ```js
	 * await module.migrateElement(data, type);
	 * ```
	 */
	async migrateElement(data: BgE.IBurgerTypeContentData, type: BurgerType) {
		if (this.#migrateElement) {
			await this.#migrateElement(data, type);
		}
	}

	/**
	 * 編集ダイアログを開いた際に呼び出されるコールバックを実行する
	 *
	 * コールバックが登録されていない場合はなにもしない
	 * @param editorDialog 編集ダイアログ
	 * @param type 対象のタイプ
	 */
	open(editorDialog: TypeEditorDialog, type: BurgerType) {
		if (this.#open) {
			this.#open(editorDialog, type);
		}
	}

	// tslint:enable:no-any trailing-comma

	/**
	 * カスタムデータにデータを登録する
	 */

	// tslint:disable-next-line:no-any
	setData(customProperty: string, value: unknown) {
		if (this.#data && customProperty in this.#data) {
			this.#data[customProperty] = value;
		}
	}
}
