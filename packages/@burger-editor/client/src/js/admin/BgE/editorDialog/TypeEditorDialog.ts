import * as BgE from '../../BgE.js';
import BurgerType from '../BurgerType.js';
import Util from '../Util.js';

import EditorDialog from './EditorDialog.js';

/**
 * タイプのコンテンツを編集するモーダルダイアログ。
 * 開く度にテンプレート(input.php由来)を clone し、data-bge-class で EditorComponent を自動生成、
 * data-bge-event でカスタムイベントをバインドする。
 * 閉じる時に clone した DOM ごと破棄し、次回は新規に構築する（状態残留の防止）。
 */
export default class TypeEditorDialog extends EditorDialog {
	/**
	 * 編集中のタイプ
	 */
	type?: BurgerType;
	#events = new AbortController();

	/**
	 * このダイアログを閉じると abort される `AbortSignal`。開くたびに新しくなる。
	 * Addon がダイアログの中に付けるイベントリスナーの `signal` に渡すと、閉じたときに外れる
	 * @returns 今開いているダイアログの `AbortSignal`
	 * @example
	 * ```js
	 * open(editorDialog) {
	 * 	editorDialog.el.addEventListener('input', update, { signal: editorDialog.signal });
	 * }
	 * ```
	 */
	get signal(): AbortSignal {
		return this.#events.signal;
	}

	/**
	 * コンストラクタ
	 * @param el 編集ダイアログの要素
	 */
	constructor(el: HTMLElement | null) {
		super(el, {
			buttons: {
				// 「キャンセル」ボタンを押すと closeメソッドが発火
				close: 'キャンセル',
				// 「完了」ボタンを押すと completeメソッドが発火
				complete: '完了',
			},
		});
	}

	/**
	 * 編集要素内のカスタムイベントを登録する
	 *
	 * HTMLには`<eventName>:<customEventName>`の形式で定義する
	 * `<eventName>`を空にした`:<customEventName>`は"click"とする。コロンの無い`<name>`は、
	 * `<name>`のイベントで`<name>`の関数を呼ぶ
	 *
	 * ```html
	 * <button data-bge-event="click:customEvent">click me!</button>
	 * ```
	 *
	 * イベントハンドラ自体は`init.js`の`registerTypeModule`の`customFunctions`で定義する
	 *
	 * ```javascript
	 * BgE.registerTypeModule('Sample', { customFunctions: { customEvent() {} } });
	 * ```
	 */
	#bindCustomEvent() {
		const eventNames = new Set(
			[...this.el.querySelectorAll<HTMLElement>('[data-bge-event]')].map(
				(element) => element.dataset.bgeEvent!.split(':')[0] || 'click',
			),
		);
		for (const eventName of eventNames) {
			this.el.addEventListener(
				eventName,
				(event) => {
					let element = (event.target as Element | null)?.closest<HTMLElement>(
						'[data-bge-event]',
					);
					while (element && this.el.contains(element)) {
						const [name, handler = name] = element.dataset.bgeEvent!.split(':');
						const type = this.type;
						const module = type?.module;
						if ((name || 'click') === eventName && type && module && handler) {
							const callback = module.customFunctions[handler];
							if (
								typeof callback === 'function' &&
								callback.call(element, event, this, type, module) === false
							) {
								event.preventDefault();
								event.stopPropagation();
								break;
							}
						}
						element =
							element.parentElement?.closest<HTMLElement>('[data-bge-event]') ?? null;
					}
				},
				{ signal: this.signal },
			);
		}
	}
	/**
	 * 編集画面内の要素をエディタコンポーネント化する
	 */
	#createEditorComponents() {
		for (const el of this.el.querySelectorAll<HTMLElement>('[data-bge-class]')) {
			// 要素に紐付けられているクラス名（コストラクタ名）を取得
			const editorComponentSubClassName = el.dataset.bgeClass ?? '';

			const editorComponentSubClassConstructor =
				// @ts-ignore
				BgE.editorComponent[editorComponentSubClassName];

			if (editorComponentSubClassConstructor) {
				// EditorComponentのサブクラスのコンストラクション 要素に機能を付加する
				const editor = new editorComponentSubClassConstructor(el, this);
				editor.afterInit();
			}
		}
	}
	/**
	 * 編集した値をハッシュで返す
	 */
	#export() {
		return extractFormData(this.el);
	}
	/**
	 * 編集画面内のインプット要素に値をエクスポートする
	 * @param values エクスポートする値
	 */
	#import(values: BgE.IBurgerTypeContentData) {
		setForm(this.el, values);
	}
	/**
	 * 編集ダイアログを閉じる時の処理
	 * @override
	 */
	protected override _close() {
		// コンポーネントオブザーバに登録されたイベントをすべて削除してリセットする
		BgE.componentObserver.off();
		// イベント移譲の解除
		this.#events.abort();
		// 内容を空にする
		this.el.replaceChildren();
		this.el.classList.remove('bge-state-drag');
		// 反映したHTMLの保存
		BgE.save();
	}
	/**
	 * 編集完了時に実行する
	 */
	override async complete() {
		if (!this.type) {
			return;
		}
		// データ抽出前の処理
		if (this.type.module) {
			this.type.module.beforeExtract(this, this.type);
		}
		// 値のバリデーションチェック
		const errMsg = this.type.validate(this.#export());
		if (errMsg) {
			alert(errMsg);
			return;
		}
		// 値をコンテンツへ反映
		await this.type.import(this.#export(), true);
		this.close();
	}

	override destroy() {
		this.#events.abort();
		super.destroy();
	}

	/**
	 * 編集ダイアログを開く
	 * @override
	 * @param type 編集するタイプ
	 */
	override open(type: BurgerType) {
		this.#events = new AbortController();
		this.type = type;
		const tmpl = BgE.getTypeEditorTemplate(this.type.name);
		if (!tmpl) {
			throw new Error(`Template not found: ${this.type.name}`);
		}
		// 編集画面を再設定
		this.el.append(tmpl);
		// 編集画面内の要素をエディタコンポーネント化
		this.#createEditorComponents();
		// カスタムイベントを登録
		this.#bindCustomEvent();
		// 登録されているデータを抽出
		const data = this.type.export();
		// beforeOpenイベントを発火
		if (this.type.module) {
			this.type.module.beforeOpen(this, this.type, data);
		}
		// 編集画面に現在の値を反映する
		this.#import(data);
		// ダイアログを開く
		super.open();
		// openイベントを発火
		if (this.type.module) {
			this.type.module.open(this, this.type);
		}
	}
}

/**
 * JSON データをフォーム要素に反映する。name="bge-{キー名}" の規約で対象要素を探索。
 * data-bge-list 内のリスト要素は子要素を clone して行数を動的に増やす。
 * @param node
 * @param values
 */
export function setForm(node: Element, values: BgE.IBurgerTypeContentData) {
	for (const [name, value] of Object.entries(values)) {
		const matchesInput = (root: Element) =>
			[...root.querySelectorAll<HTMLInputElement>('[name]')].filter(
				(item) => item.name === `bge-${name}`,
			);
		const matchesView = (root: Element) =>
			[...root.querySelectorAll<HTMLElement>('[data-bge]')].filter((item) =>
				item.dataset.bge?.includes(name),
			);
		if (Array.isArray(value)) {
			const lists = new Set(
				matchesInput(node).flatMap((input) => {
					const list = input.closest('[data-bge-list]');
					return list ? [list] : [];
				}),
			);
			const firstItem = [...lists].find(
				(list) => list.firstElementChild,
			)?.firstElementChild;
			if (!firstItem) {
				continue;
			}
			let count = [...lists].reduce((total, list) => total + list.children.length, 0);
			while (value.length > count) {
				for (const list of lists) {
					list.append(firstItem.cloneNode(true));
					count++;
				}
			}
			const inputs = [...lists].flatMap(matchesInput);
			const views = [...lists].flatMap(matchesView);
			for (const [index, input] of inputs.entries()) {
				setFormItem(input, value[index] || '');
			}
			for (const [index, view] of views.entries()) {
				BurgerType.datumToElement(name, value[index] || '', view);
			}
		} else {
			for (const input of matchesInput(node)) {
				setFormItem(input, value);
			}
			for (const view of matchesView(node)) {
				BurgerType.datumToElement(name, value, view);
			}
		}
	}
}

/**
 * 単一のフォーム要素に値を設定する。checkbox/radio はチェック状態を制御。
 * @param node 対象の input 要素
 * @param value 設定する値
 */
function setFormItem(node: HTMLInputElement, value: BgE.IBurgerTypeContentDatum) {
	if (node.type.toLowerCase() === 'checkbox') {
		if (typeof value === 'string') {
			node.checked = /false|0+/i.test(value) ? false : !!value;
		} else {
			node.checked = !!value;
		}
	}

	if (node.type.toLowerCase() === 'radio') {
		let checked: boolean;
		if (node.value) {
			checked = node.value === value;
		} else {
			checked = !!value;
		}
		node.checked = checked;
	} else if (node.placeholder === value) {
		// placeholder と同じ値の場合は空を渡す
		node.value = '';
	} else {
		node.value = `${value}`;
	}
}

/**
 * フォーム要素から name="bge-*" の値を収集し、IBurgerTypeContentData に正規化する。
 * checkbox は boolean、radio は選択値、それ以外は string として抽出。
 * @param node
 */
export function extractFormData(node: Element) {
	const raws: BgE.IBurgerTypeContentRawMataDatum[] = [];
	const inputs = [
		...node.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(
			'[name^=bge-]',
		),
	];
	for (const input of inputs) {
		if (input.type === 'radio') {
			continue;
		}
		const key = input.name.replace(/^bge-(.+)/i, '$1');
		const datum =
			input instanceof HTMLSelectElement && input.multiple
				? ([...input.selectedOptions]
						.filter((option) => !option.disabled && !option.closest('optgroup[disabled]'))
						.map((option) => option.value) as unknown as BgE.IBurgerTypeContentDatum)
				: input.type === 'checkbox'
					? (input as HTMLInputElement).checked
					: input.value;
		raws.push({ key, datum, isArray: input.closest('[data-bge-list]') !== null });
	}
	const extractedNames = new Set<string>();
	for (const input of inputs) {
		const radio = input as HTMLInputElement;
		const key = radio.name.replace(/^bge-(.+)/i, '$1');
		if (radio.type !== 'radio' || !radio.checked || extractedNames.has(key)) {
			continue;
		}
		raws.push({
			key,
			datum: radio.value,
			isArray: radio.closest('[data-bge-list]') !== null,
		});
		extractedNames.add(key);
	}
	return Util.dataOptimize(raws);
}
