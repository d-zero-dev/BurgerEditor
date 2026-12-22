/**
 * `<bge-wysiwyg-editor>`: ツールバーとモード切り替えUIを持つ親要素。
 * 編集本体は子要素 `<bge-wysiwyg>` に委ねる。
 *
 * 状態の所有者は子要素だけ。`mode` / `hasStructureChange` / TipTapの状態は
 * `<bge-wysiwyg>` が持ち、親は都度それを読み取るだけで複製しない。親側に
 * コピーを持つと、子が自分でモードを変えたとき（初期値に表示できない構造が
 * あってHTMLモードで開く、HTMLモードからの復帰を構造変更で拒否する等）に
 * 親の表示とずれるため。
 *
 * データは子→親の単方向に流れる。子は `transaction`（TipTapのトランザクション
 * ごと。`detail.state` はツールバー状態）と `bge:structure-change`
 * （`hasStructureChange` が変化したときのみ）を `bubbles` / `composed` 付きで
 * 発火し、親はそれを購読してUIを同期する。親から子への操作は `mode` 代入と
 * `toggle*()` 呼び出しに限り、結果は子の状態を読み直して確認する（代入が
 * 拒否されることがあるため）。
 *
 * マークアップボタンは両方のイベントを購読する。`transaction` だけでは
 * HTMLモード中に `hasStructureChange` が変わってもボタンが更新されないため。
 * ただし `bge:structure-change` はモード切り替えのたびには発火しないので、
 * モード切り替えUIのハンドラーでも切り替え成功直後にボタンを直接更新する。
 * 購読と初期状態の反映は「リスナー登録→現在値の読み取り」の順で行い、
 * 登録前に発火したイベントの取りこぼしを防ぐ。リスナーは `AbortController`
 * の signal で登録し、dispose 時にまとめて解除する。
 */
import type { BgeWysiwygElement } from '../bge-wysiwyg-element/index.js';
import type { BgeMode, EditorState } from '../bge-wysiwyg-element/types.js';
import type { ElementSeed } from '../utils/types.js';
import type { Extensions } from '@tiptap/core';

import IconAlignBoxCenterStretch from '@tabler/icons/outline/align-box-center-stretch.svg?raw';
import IconAlignCenter from '@tabler/icons/outline/align-center.svg?raw';
import IconAlignLeft from '@tabler/icons/outline/align-left.svg?raw';
import IconAlignRight from '@tabler/icons/outline/align-right.svg?raw';
import IconBlockquote from '@tabler/icons/outline/blockquote.svg?raw';
import IconBold from '@tabler/icons/outline/bold.svg?raw';
import IconCloud from '@tabler/icons/outline/cloud.svg?raw';
import IconCode from '@tabler/icons/outline/code.svg?raw';
import IconH1 from '@tabler/icons/outline/h-1.svg?raw';
import IconH2 from '@tabler/icons/outline/h-2.svg?raw';
import IconH3 from '@tabler/icons/outline/h-3.svg?raw';
import IconH4 from '@tabler/icons/outline/h-4.svg?raw';
import IconH5 from '@tabler/icons/outline/h-5.svg?raw';
import IconH6 from '@tabler/icons/outline/h-6.svg?raw';
import IconIndentDecrease from '@tabler/icons/outline/indent-decrease.svg?raw';
import IconIndentIncrease from '@tabler/icons/outline/indent-increase.svg?raw';
import IconItalic from '@tabler/icons/outline/italic.svg?raw';
import IconLink from '@tabler/icons/outline/link.svg?raw';
import IconOrderedList from '@tabler/icons/outline/list-numbers.svg?raw';
import IconBulletList from '@tabler/icons/outline/list.svg?raw';
import IconNotes from '@tabler/icons/outline/notes.svg?raw';
import IconStrikethrough from '@tabler/icons/outline/strikethrough.svg?raw';
import IconSubscript from '@tabler/icons/outline/subscript.svg?raw';
import IconSuperscript from '@tabler/icons/outline/superscript.svg?raw';
import IconUnderline from '@tabler/icons/outline/underline.svg?raw';

import { defineBgeWysiwygElement } from '../bge-wysiwyg-element/index.js';
import { getCurrentEditorState } from '../utils/get-current-editor-state.js';

/**
 * ツールバーボタン型（kebab-case）をEditorStateキー（camelCase）にマッピング
 * ボタン名とstateキーが異なる8箇所を処理
 */
const BUTTON_TO_STATE_KEY_MAP: Record<string, keyof EditorState> = {
	bold: 'bold',
	italic: 'italic',
	underline: 'underline',
	strikethrough: 'strike',
	code: 'code',
	link: 'link',
	'button-like-link': 'buttonLikeLink',
	blockquote: 'blockquote',
	'bullet-list': 'bulletList',
	'ordered-list': 'orderedList',
	'list-indent': 'listIndent',
	'list-outdent': 'listOutdent',
	note: 'note',
	h1: 'h1',
	h2: 'h2',
	h3: 'h3',
	h4: 'h4',
	h5: 'h5',
	h6: 'h6',
	'flex-box': 'flexBox',
	subscript: 'subscript',
	superscript: 'superscript',
	'align-start': 'alignStart',
	'align-center': 'alignCenter',
	'align-end': 'alignEnd',
	image: 'image',
} as const;

/** 状態（押下）を持たず、押すたびに 1 回だけ作用するボタン */
const NON_TOGGLE_BUTTONS: ReadonlySet<string> = new Set(['list-indent', 'list-outdent']);

/** `data-bge-toolbar-button` の値からスクリーンリーダー向けの操作名へ */
const TOOLBAR_BUTTON_ACCESSIBLE_NAMES: Readonly<Record<string, string>> = {
	bold: '太字',
	italic: '斜体',
	underline: '下線',
	strikethrough: '取り消し線',
	subscript: '下付き',
	superscript: '上付き',
	code: 'コード',
	link: 'リンク',
	'button-like-link': 'ボタン風リンク',
	blockquote: '引用',
	'bullet-list': '箇条書き',
	'ordered-list': '番号付きリスト',
	'list-indent': 'リストの字下げ',
	'list-outdent': 'リストの字上げ',
	note: 'ノートブロック',
	h1: '見出しレベル1',
	h2: '見出しレベル2',
	h3: '見出しレベル3',
	h4: '見出しレベル4',
	h5: '見出しレベル5',
	h6: '見出しレベル6',
	'flex-box': 'フレックスボックス',
	'align-start': '左寄せ',
	'align-center': '中央寄せ',
	'align-end': '右寄せ',
} as const;

const TOOLBAR_ACCESSIBLE_NAME = '書式';
const MODE_SELECTOR_ACCESSIBLE_NAME = '編集モード';

/**
 *
 * @param rawSvg
 */
function iconSvgWithAriaHidden(rawSvg: string): string {
	return rawSvg.replace(/^<svg\b/, '<svg aria-hidden="true"');
}

/**
 * アイコンだけのツールバーボタン。client のブロックメニューと同様に
 * `aria-labelledby` とアンカー配置のツールチップで操作名を示す。
 * @param editorId
 * @param toggleCommand
 * @param command
 * @param icon
 * @param innerMarkup
 */
function renderIconToolbarButton(
	editorId: string,
	toggleCommand: string,
	command: string,
	icon: string,
	innerMarkup?: string,
): string {
	const label = TOOLBAR_BUTTON_ACCESSIBLE_NAMES[command];
	if (!label) {
		throw new Error(`Missing accessible name for toolbar button: ${command}`);
	}
	const labelId = `${editorId}-toolbar-label-${command}`;
	const anchorName = `--anchor-${editorId}-${command}`;
	const buttonContent = innerMarkup ?? iconSvgWithAriaHidden(icon);
	return `<div data-bge-toolbar-button-host style="--name: ${anchorName}">
		<button type="button" ${toggleCommand} data-bge-toolbar-button="${command}" aria-labelledby="${labelId}">${buttonContent}</button>
		<span id="${labelId}">${label}</span>
	</div>`;
}

export interface BgeWysiwygEditorElementOptions {
	extensions?: Extensions;
	wrapperElement?: ElementSeed;
	experimental?: {
		textOnlyMode?: boolean;
	};
}

/**
 * `wrapperElement` / `experimental.textOnlyMode` はモジュールの static
 * プロパティに書き込まれ、`global`（既定は `window`、すなわちdocument単位）
 * に定義される全ての `<bge-wysiwyg-editor>` / `<bge-wysiwyg>` に適用される。
 * 同一documentに複数のBurgerEditorエンジンを置く場合でも、この設定は
 * エンジン間で共有される前提でよい。プレビューiframeへ注入するコンテンツ
 * CSS自体はエンジンごとに個別注入されるため、共有されて困るのはこの
 * className/モード分岐だけであり、エンジンごとに値を分けたい要求が
 * 生じたら要素の属性に切り出す
 * @param options
 * @param global
 */
export function defineBgeWysiwygEditorElement(
	options?: BgeWysiwygEditorElementOptions,
	global: Window = window,
) {
	defineBgeWysiwygElement(options, global);

	if (options?.wrapperElement) {
		BgeWysiwygEditorElement.wrapperElement = options.wrapperElement;
	}

	if (options?.experimental?.textOnlyMode !== undefined) {
		BgeWysiwygEditorElement.experimentalTextOnlyMode = options.experimental.textOnlyMode;
	}

	const tagName = `bge-wysiwyg-editor`;
	if (!global.customElements.get(tagName)) {
		global.customElements.define(tagName, BgeWysiwygEditorElement);
	}
}

export class BgeWysiwygEditorElement extends HTMLElement {
	#contentCss: string | null = null;
	#disposables: DisposableStack | null = null;
	#wysiwygElement: BgeWysiwygElement | null = null;

	/**
	 * CSS applied inside the WYSIWYG surface so it matches the published
	 * page's styling. A plain property (not an attribute) — React 19 sets
	 * it directly on custom elements, so consumers pass it as a JSX prop
	 * instead of calling {@link setStyle} imperatively. Settable before
	 * the element connects; the value is applied once the inner
	 * `<bge-wysiwyg>` exists.
	 */
	get contentCss(): string | null {
		return this.#contentCss;
	}
	set contentCss(css: string) {
		this.#contentCss = css;
		this.#wysiwygElement?.setStyle(css);
	}
	get editor() {
		if (!this.#wysiwygElement) {
			throw new ReferenceError('<bge-wysiwyg-editor> is not connected');
		}
		return this.#wysiwygElement.editor;
	}
	get name() {
		return this.getAttribute('name') ?? '';
	}
	get value() {
		if (!this.#wysiwygElement) {
			throw new ReferenceError('<bge-wysiwyg-editor> is not connected');
		}
		return this.#wysiwygElement.value;
	}
	/**
	 * 現在のエディタモードを取得
	 * @returns 'wysiwyg' | 'html' | 'text-only'
	 */
	get mode(): BgeMode {
		if (!this.#wysiwygElement) {
			throw new ReferenceError('<bge-wysiwyg-editor> is not connected');
		}
		return this.#wysiwygElement.mode;
	}
	constructor() {
		super();

		// 注意: カスタム要素のコンストラクタでは属性設定・子要素構築を
		// 行ってはならない（document.createElement経由 = React JSX で
		// NotSupportedError になる）。DOM構築は connectedCallback で行う。
		const innerHTMLDescriptor = Object.getOwnPropertyDescriptor(
			Element.prototype,
			'innerHTML',
		)!;
		Object.defineProperty(this, 'innerHTML', {
			configurable: true,
			enumerable: true,
			get() {
				return innerHTMLDescriptor.get!.call(this);
			},
			set: (value: string) => {
				if (!this.#wysiwygElement) {
					// 初期化前はプレーンなinnerHTMLとして受け、初期値の源にする
					innerHTMLDescriptor.set!.call(this, value);
					return;
				}
				this.#wysiwygElement.value = value;
			},
		});
	}

	[Symbol.dispose](): void {
		this.#disposables?.dispose();
	}
	connectedCallback() {
		// disposables生存中（同一タスク内の再接続=DOM移動）は何もしない。
		// 破棄済み、または初回接続の場合のみ再初期化する
		if (this.#disposables && !this.#disposables.disposed) {
			return;
		}
		this.#initialize();
	}

	/**
	 * `Node.moveBefore()`（Chrome 133+）によるDOM移動はdisconnectedCallback /
	 * connectedCallbackを発火させないため、no-opのままエディタ状態を温存する
	 */
	connectedMoveCallback(): void {}
	disconnectedCallback() {
		const disposables = this.#disposables;
		queueMicrotask(() => {
			if (!this.isConnected) {
				disposables?.dispose();
			}
		});
	}

	setStyle(css: string) {
		if (!this.#wysiwygElement) {
			throw new ReferenceError('<bge-wysiwyg-editor> is not connected');
		}
		this.#wysiwygElement.setStyle(css);
	}
	syncWysiwygToTextarea() {
		if (!this.#wysiwygElement) {
			throw new ReferenceError('<bge-wysiwyg-editor> is not connected');
		}
		this.#wysiwygElement.syncWysiwygToTextarea();
	}
	#buildToolbar() {
		const initialValue = (
			Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML')!.get!.call(
				this,
			) as string
		).trim();
		const label = this.getAttribute('label') ?? '内容';
		const itemName = this.getAttribute('item-name');

		if (!this.id) {
			this.id = `bge-wysiwyg-editor-${BgeWysiwygEditorElement.#uid++}`;
		}
		const toggleCommand = `command="--wysiwyg-toggle" commandfor="${this.id}"`;

		const setPlainInnerHTML = Object.getOwnPropertyDescriptor(
			Element.prototype,
			'innerHTML',
		)!.set!;

		const commands: ReadonlyArray<string> =
			// Get commands from attribute
			this.getAttribute('commands')
				?.split(',')
				.map((command) => command.trim().toLowerCase()) ??
			// Default commands
			BgeWysiwygEditorElement.defaultCommands;

		// ツールバーの Tab 停止と矢印キー移動は focusgroup 属性に任せる。未対応の
		// ブラウザでは、ボタンごとに Tab で止まるだけで操作はできるので、
		// roving tabindex のスクリプトで補わない
		setPlainInnerHTML.call(
			this,
			`
			<fieldset>
				<legend>${label}</legend>
				<div data-bge-toolbar role="toolbar" aria-label="${TOOLBAR_ACCESSIBLE_NAME}" focusgroup="toolbar">
					<div data-bge-toolbar-group>
						${commands.includes('bold') ? renderIconToolbarButton(this.id, toggleCommand, 'bold', IconBold) : ''}
						${commands.includes('italic') ? renderIconToolbarButton(this.id, toggleCommand, 'italic', IconItalic) : ''}
						${commands.includes('strikethrough') ? renderIconToolbarButton(this.id, toggleCommand, 'strikethrough', IconStrikethrough) : ''}
						${commands.includes('underline') ? renderIconToolbarButton(this.id, toggleCommand, 'underline', IconUnderline) : ''}
						${commands.includes('subscript') ? renderIconToolbarButton(this.id, toggleCommand, 'subscript', IconSubscript) : ''}
						${commands.includes('superscript') ? renderIconToolbarButton(this.id, toggleCommand, 'superscript', IconSuperscript) : ''}
						${commands.includes('code') ? renderIconToolbarButton(this.id, toggleCommand, 'code', IconCode) : ''}
						${commands.includes('link') ? renderIconToolbarButton(this.id, toggleCommand, 'link', IconLink) : ''}
						${commands.includes('button-like-link') ? renderIconToolbarButton(this.id, toggleCommand, 'button-like-link', IconCloud) : ''}
						${commands.includes('blockquote') ? renderIconToolbarButton(this.id, toggleCommand, 'blockquote', IconBlockquote) : ''}
						${commands.includes('bullet-list') ? renderIconToolbarButton(this.id, toggleCommand, 'bullet-list', IconBulletList) : ''}
						${commands.includes('ordered-list') ? renderIconToolbarButton(this.id, toggleCommand, 'ordered-list', IconOrderedList) : ''}
						${commands.includes('list-indent') ? renderIconToolbarButton(this.id, toggleCommand, 'list-indent', IconIndentIncrease) : ''}
						${commands.includes('list-outdent') ? renderIconToolbarButton(this.id, toggleCommand, 'list-outdent', IconIndentDecrease) : ''}
						${commands.includes('note') ? renderIconToolbarButton(this.id, toggleCommand, 'note', IconNotes) : ''}
						${commands.includes('h1') ? renderIconToolbarButton(this.id, toggleCommand, 'h1', IconH1) : ''}
						${commands.includes('h2') ? renderIconToolbarButton(this.id, toggleCommand, 'h2', IconH2) : ''}
						${commands.includes('h3') ? renderIconToolbarButton(this.id, toggleCommand, 'h3', IconH3) : ''}
						${commands.includes('h4') ? renderIconToolbarButton(this.id, toggleCommand, 'h4', IconH4) : ''}
						${commands.includes('h5') ? renderIconToolbarButton(this.id, toggleCommand, 'h5', IconH5) : ''}
						${commands.includes('h6') ? renderIconToolbarButton(this.id, toggleCommand, 'h6', IconH6) : ''}
						${commands.includes('flex-box') ? renderIconToolbarButton(this.id, toggleCommand, 'flex-box', IconAlignBoxCenterStretch, `<span data-bge-rotate>${iconSvgWithAriaHidden(IconAlignBoxCenterStretch)}</span>`) : ''}
						${commands.includes('align-start') ? renderIconToolbarButton(this.id, toggleCommand, 'align-start', IconAlignLeft) : ''}
						${commands.includes('align-center') ? renderIconToolbarButton(this.id, toggleCommand, 'align-center', IconAlignCenter) : ''}
						${commands.includes('align-end') ? renderIconToolbarButton(this.id, toggleCommand, 'align-end', IconAlignRight) : ''}
					</div>
					<div data-bge-toolbar-group ${
						// select は矢印キーを自分で使うので、ツールバーの矢印キー移動から外して Tab で止める
						BgeWysiwygEditorElement.experimentalTextOnlyMode ? 'focusgroup="none"' : ''
					}>
						${
							BgeWysiwygEditorElement.experimentalTextOnlyMode
								? `<select data-bge-mode-selector aria-label="${MODE_SELECTOR_ACCESSIBLE_NAME}">
								<option value="wysiwyg">デザインモード</option>
								<option value="text-only">テキスト編集モード</option>
								<option value="html">HTMLモード</option>
							</select>`
								: `<button type="button" command="--wysiwyg-html-mode" commandfor="${this.id}" data-bge-toolbar-button="html-mode">HTML Mode</button>`
						}
					</div>
				</div>
				<bge-wysiwyg ${itemName ? `item-name="${itemName}"` : ''}>
					${initialValue}
				</bge-wysiwyg>
			</fieldset>
		`,
		);
	}
	#initialize(): void {
		const stack = new DisposableStack();
		this.#disposables = stack;

		stack.defer(() => {
			this.#wysiwygElement = null;
		});

		const abortController = new AbortController();
		stack.defer(() => {
			abortController.abort();
		});

		this.#buildToolbar();

		this.#wysiwygElement = this.querySelector<BgeWysiwygElement>('bge-wysiwyg')!;

		if (!this.#wysiwygElement) {
			throw new Error('bge-wysiwyg-editor is not connected');
		}
		const wysiwygElement = this.#wysiwygElement;

		// contentCssがconnectedCallback（＝ #wysiwygElement 生成）より先に
		// プロパティとして設定されていた場合、ここで反映する
		if (this.#contentCss != null) {
			wysiwygElement.setStyle(this.#contentCss);
		}
		stack.defer(() => {
			try {
				const setPlainInnerHTML = Object.getOwnPropertyDescriptor(
					Element.prototype,
					'innerHTML',
				)!.set!;
				setPlainInnerHTML.call(this, wysiwygElement.value);
			} catch (error) {
				// 子要素が自身のdisconnectedCallback経由で既に破棄済みの場合、
				// value取得がReferenceErrorになる（親子同時切断時のレース）。
				// 書き戻しはスキップするが、無音にはしない — 開発時に気づける
				// ようにする
				if (process.env.NODE_ENV !== 'production') {
					// eslint-disable-next-line no-console
					console.warn(
						'<bge-wysiwyg-editor>: skipped writing the inner value back to plain innerHTML on dispose (the inner <bge-wysiwyg> was already disposed)',
						error,
					);
				}
			}
			wysiwygElement[Symbol.dispose]();
		});

		const buttons = this.querySelectorAll<HTMLButtonElement>('[data-bge-toolbar-button]');

		// ツールバーボタンは commandfor でこの要素を指す（Invoker Commands API）
		this.addEventListener(
			'command',
			(event) => {
				if (event.command !== '--wysiwyg-toggle') {
					return;
				}
				const source = event.source;
				if (!(source instanceof HTMLButtonElement)) {
					return;
				}
				if (!this.#wysiwygElement) {
					throw new ReferenceError('<bge-wysiwyg-editor> is not connected');
				}
				bindToggle(source, this.#wysiwygElement);
			},
			{ signal: abortController.signal },
		);

		this.#wysiwygElement.addEventListener(
			'transaction',
			(event) => {
				for (const button of buttons) {
					updateButtonState(button, event.detail.state, this);
				}
			},
			{ signal: abortController.signal },
		);

		// structure-changeイベント（HTMLモード切り替え時）にもボタン状態を更新
		this.#wysiwygElement.addEventListener(
			'bge:structure-change',
			() => {
				const currentState = getCurrentEditorState(this.#wysiwygElement!);
				for (const button of buttons) {
					updateButtonState(button, currentState, this);
				}
			},
			{ signal: abortController.signal },
		);

		// マークアップボタンの初期状態を設定
		const initialState = getCurrentEditorState(this.#wysiwygElement);
		for (const button of buttons) {
			updateButtonState(button, initialState, this);
		}

		// experimental.textOnlyMode による UI 分岐
		if (BgeWysiwygEditorElement.experimentalTextOnlyMode) {
			// experimental.textOnlyMode = true: Select要素で3モード切り替え
			const modeSelector = this.querySelector<HTMLSelectElement>(
				'[data-bge-mode-selector]',
			);
			if (!modeSelector) {
				throw new Error('Mode selector not found');
			}

			// 初期状態のselect値を設定
			modeSelector.value = this.#wysiwygElement.mode;

			// デザインモードオプションの参照を取得
			const wysiwygOption = modeSelector.querySelector<HTMLOptionElement>(
				'option[value="wysiwyg"]',
			);

			// 構造変更イベントでデザインモードオプションをdisable/enable
			const handleStructureChange = (event: Event) => {
				const hasStructureChange = (event as CustomEvent<{ hasStructureChange: boolean }>)
					.detail.hasStructureChange;
				if (wysiwygOption) {
					wysiwygOption.disabled = hasStructureChange;
				}
				// モードが変更された可能性があるので、セレクトボックスの値も同期
				modeSelector.value = this.#wysiwygElement!.mode;
			};
			this.#wysiwygElement.addEventListener(
				'bge:structure-change',
				handleStructureChange,
				{
					signal: abortController.signal,
				},
			);

			// 初期状態のデザインモードオプションを設定（イベントリスナー登録後）
			if (wysiwygOption) {
				wysiwygOption.disabled = this.#wysiwygElement.hasStructureChange;
			}

			// Selectのchangeイベントハンドラー
			modeSelector.addEventListener(
				'change',
				() => {
					if (!this.#wysiwygElement) {
						throw new ReferenceError('<bge-wysiwyg-editor> is not connected');
					}

					const newMode = modeSelector.value as BgeMode;
					const currentMode = this.#wysiwygElement.mode;

					// モードを設定
					this.#wysiwygElement.mode = newMode;

					// 実際にモードが変更されたか確認
					if (this.#wysiwygElement.mode === newMode) {
						// モード変更成功時、全ボタンを即座に更新
						const currentState = getCurrentEditorState(this.#wysiwygElement);
						for (const button of buttons) {
							updateButtonState(button, currentState, this);
						}
					} else {
						// 切り替えが防止された場合、selectの値を元に戻す
						modeSelector.value = currentMode;
					}
				},
				{ signal: abortController.signal },
			);
		} else {
			// experimental.textOnlyMode = false: wysiwyg / html を切り替えるHTMLモードボタンのみ
			const htmlModeButton = this.querySelector<HTMLButtonElement>(
				'[data-bge-toolbar-button="html-mode"]',
			);
			if (!htmlModeButton) {
				throw new Error('HTML mode button not found');
			}

			// HTMLモードボタンのコマンドハンドラー
			this.addEventListener(
				'command',
				(event) => {
					if (event.command !== '--wysiwyg-html-mode') {
						return;
					}
					if (!this.#wysiwygElement) {
						throw new ReferenceError('<bge-wysiwyg-editor> is not connected');
					}

					const currentMode = this.#wysiwygElement.mode;
					const newMode = currentMode === 'html' ? 'wysiwyg' : 'html';

					htmlModeButton.ariaPressed = newMode === 'html' ? 'true' : 'false';
					this.#wysiwygElement.mode = newMode;

					if (this.#wysiwygElement.mode === newMode) {
						// モード変更成功時、全ボタンを即座に更新
						const currentState = getCurrentEditorState(this.#wysiwygElement);
						for (const button of buttons) {
							updateButtonState(button, currentState, this);
						}

						const hasStructureChange = this.#wysiwygElement.hasStructureChange;
						htmlModeButton.disabled = newMode === 'html' && hasStructureChange;
					} else {
						htmlModeButton.ariaPressed = currentMode === 'html' ? 'true' : 'false';
					}
				},
				{ signal: abortController.signal },
			);

			// 構造変更イベントでボタンの状態を更新。子が自分でHTMLモードへ切り替える
			// ことがある（空の状態に表示できない構造を代入したとき）ので、
			// aria-pressedも子のモードから読み直す
			this.#wysiwygElement.addEventListener(
				'bge:structure-change',
				(event) => {
					const hasStructureChange = (
						event as CustomEvent<{ hasStructureChange: boolean }>
					).detail.hasStructureChange;
					const isHtmlMode = this.#wysiwygElement!.mode === 'html';
					htmlModeButton.ariaPressed = isHtmlMode ? 'true' : 'false';
					htmlModeButton.disabled = isHtmlMode && hasStructureChange;
				},
				{ signal: abortController.signal },
			);

			// 初期状態を設定（イベントリスナー登録後）
			const isHtmlMode = this.#wysiwygElement.mode === 'html';
			htmlModeButton.ariaPressed = isHtmlMode ? 'true' : 'false';
			htmlModeButton.disabled = isHtmlMode && this.#wysiwygElement.hasStructureChange;
		}
	}

	static #uid = 0;

	static extensions: Extensions | null = null;

	static wrapperElement: ElementSeed | null = null;

	static experimentalTextOnlyMode: boolean = false;

	static defaultCommands = [
		'bold',
		'italic',
		'underline',
		'strikethrough',
		'subscript',
		'superscript',
		'link',
		'button-like-link',
		'blockquote',
		'bullet-list',
		'ordered-list',
		'list-indent',
		'list-outdent',
		'note',
		'h3',
		'h4',
		'h5',
		'h6',
		'flex-box',
		'align-start',
		'align-center',
		'align-end',
	] as const;
}

/**
 *
 * @param button
 * @param wysiwygElement
 */
function bindToggle(button: HTMLButtonElement, wysiwygElement: BgeWysiwygElement) {
	const buttonType = button.dataset.bgeToolbarButton;
	switch (buttonType) {
		case 'bold': {
			wysiwygElement.toggleBold();
			break;
		}
		case 'italic': {
			wysiwygElement.toggleItalic();
			break;
		}
		case 'underline': {
			wysiwygElement.toggleUnderline();
			break;
		}
		case 'strikethrough': {
			wysiwygElement.toggleStrike();
			break;
		}
		case 'code': {
			wysiwygElement.toggleCode();
			break;
		}
		case 'link': {
			if (wysiwygElement.isActive('link')) {
				if (confirm('Are you sure you want to remove the link?')) {
					wysiwygElement.toggleLink();
				}
				break;
			}
			const link = prompt('Enter the link URL');
			if (!link) {
				break;
			}
			wysiwygElement.toggleLink({ href: link });
			break;
		}
		case 'button-like-link': {
			if (wysiwygElement.isActive('buttonLikeLink')) {
				if (confirm('Are you sure you want to remove the button-like-link?')) {
					wysiwygElement.toggleButtonLikeLink();
				}
				break;
			}
			const link = prompt('Enter the link URL');
			if (!link) {
				break;
			}
			wysiwygElement.toggleButtonLikeLink({ href: link });
			break;
		}
		case 'blockquote': {
			wysiwygElement.toggleBlockquote();
			break;
		}
		case 'bullet-list': {
			wysiwygElement.toggleBulletList();
			break;
		}
		case 'ordered-list': {
			wysiwygElement.toggleOrderedList();
			break;
		}
		case 'list-indent': {
			wysiwygElement.indentListItem();
			break;
		}
		case 'list-outdent': {
			wysiwygElement.outdentListItem();
			break;
		}
		case 'note': {
			wysiwygElement.toggleNote();
			break;
		}
		case 'h1': {
			wysiwygElement.toggleHeading(1);
			break;
		}
		case 'h2': {
			wysiwygElement.toggleHeading(2);
			break;
		}
		case 'h3': {
			wysiwygElement.toggleHeading(3);
			break;
		}
		case 'h4': {
			wysiwygElement.toggleHeading(4);
			break;
		}
		case 'h5': {
			wysiwygElement.toggleHeading(5);
			break;
		}
		case 'h6': {
			wysiwygElement.toggleHeading(6);
			break;
		}
		case 'flex-box': {
			wysiwygElement.toggleFlexBox();
			break;
		}
		case 'subscript': {
			wysiwygElement.toggleSubscript();
			break;
		}
		case 'superscript': {
			wysiwygElement.toggleSuperscript();
			break;
		}
		case 'align-start': {
			wysiwygElement.toggleAlign('start');
			break;
		}
		case 'align-center': {
			wysiwygElement.toggleAlign('center');
			break;
		}
		case 'align-end': {
			wysiwygElement.toggleAlign('end');
			break;
		}
	}
}

/**
 * エディタ状態に基づいて単一ボタンのdisabledとaria-pressed状態を更新
 * @param button - 更新するボタン要素
 * @param state - 全ボタンの状態を含む現在のエディタ状態
 * @param editorElement - モード確認用のエディタ要素
 */
function updateButtonState(
	button: HTMLButtonElement,
	state: EditorState,
	editorElement: BgeWysiwygEditorElement,
) {
	const buttonType = button.dataset.bgeToolbarButton;

	if (!buttonType) {
		return;
	}

	// モード切り替えボタンはスキップ - 独自の状態管理
	if (buttonType === 'html-mode' || buttonType === 'text-only-mode') {
		return;
	}

	// このボタン型に対応するstateキーを取得
	const stateKey = BUTTON_TO_STATE_KEY_MAP[buttonType];

	if (!stateKey) {
		// 未知のボタン型 - 開発時に警告だがクラッシュはしない
		if (process.env.NODE_ENV !== 'production') {
			// eslint-disable-next-line no-console
			console.warn(`Unknown button type: ${buttonType}`);
		}
		return;
	}

	// 非WYSIWYGモードかチェック
	const currentMode = editorElement.mode;
	const isNonWysiwygMode = currentMode === 'html' || currentMode === 'text-only';

	// エディタ状態からボタン状態を更新
	const buttonState = state[stateKey];
	button.disabled = isNonWysiwygMode || buttonState.disabled;
	if (NON_TOGGLE_BUTTONS.has(buttonType)) {
		// 押しっぱなしにならない操作は、トグルボタンとして読まれないよう aria-pressed を付けない
		button.removeAttribute('aria-pressed');
		return;
	}
	button.ariaPressed = buttonState.active ? 'true' : 'false';
}
