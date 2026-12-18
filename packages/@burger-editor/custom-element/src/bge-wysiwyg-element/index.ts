import type { ElementSeed } from '../utils/types.js';
import type { BgeMode, BgeWysiwygElementOptions, Transaction } from './types.js';
import type { Extensions } from '@tiptap/core';

import { normalizeHtmlStructure } from '@burger-editor/utils';
import { Editor } from '@tiptap/core';

import { BgeWysiwygEditorKit } from '../tiptap-extentions/index.js';
import {
	BgeStarterKit,
	canIndentListItem,
	canOutdentListItem,
} from '../tiptap-extentions/starter-kit.js';
import { createElement } from '../utils/create-element.js';
import { getCurrentEditorState } from '../utils/get-current-editor-state.js';

import { controlUIStyles, editorContentStyles } from './styles.js';
import { TextOnlyModeController } from './text-only-mode.js';

declare global {
	interface HTMLElementEventMap {
		/**
		 * TipTapのトランザクションごとに `<bge-wysiwyg>` が発火する（bubbles / composed）。
		 * `detail.state` はTipTap/ProseMirrorの `EditorState` ではなく、
		 * ツールバー向けに要約したノード/マークごとの `{ active, disabled }`
		 */
		transaction: CustomEvent<Transaction>;
	}
}

/**
 * HTMLモードで構造変更があるときに表示する文言。
 * UIはユーザーの行動（「〜で編集してください」）ではなく状態だけを説明する。
 * 利用できる他のモードはツールバーから分かるため、experimental.textOnlyModeでも文言を分けない
 */
const STRUCTURE_CHANGE_MESSAGE =
	'デザインモードで表示できないHTML構造が含まれているため、デザインモードに切り替えはできません。';

/**
 *
 * @param options
 * @param global
 */
export function defineBgeWysiwygElement(
	options?: BgeWysiwygElementOptions,
	global: Window = window,
) {
	if (options?.extensions) {
		BgeWysiwygElement.extensions = options.extensions;
	}

	if (options?.wrapperElement) {
		BgeWysiwygElement.wrapperElement = options.wrapperElement;
	}

	if (options?.experimental?.textOnlyMode !== undefined) {
		BgeWysiwygElement.experimentalTextOnlyMode = options.experimental.textOnlyMode;
	}

	const tagName = `bge-wysiwyg`;
	if (!global.customElements.get(tagName)) {
		global.customElements.define(tagName, BgeWysiwygElement);
	}
}

export class BgeWysiwygElement extends HTMLElement {
	#disposables: DisposableStack | null = null;
	#editor: Editor | null = null;
	#editorRoot: HTMLDivElement | null = null;
	#hasStructureChange = false;
	#isExpectingHTML = false;
	#isInitializing = true;
	#previewStyle: HTMLStyleElement | null = null;
	#structureChangeMessage: HTMLDivElement | null = null;
	#textarea: HTMLTextAreaElement | null = null;
	#textareaDescriptor: PropertyDescriptor | null = null;
	#textOnlyMode: TextOnlyModeController | null = null;

	get value() {
		if (!this.#textarea) {
			throw new ReferenceError('<bge-wysiwyg> is not connected');
		}

		// text-onlyモードの場合
		if (this.mode === 'text-only') {
			return this.#textOnlyMode?.getValue(this.#textarea.value) ?? this.#textarea.value;
		}

		// Wysiwygモードの場合、Tiptapエディタから値を取得
		if (this.mode === 'wysiwyg') {
			if (!this.#editor) {
				throw new ReferenceError('<bge-wysiwyg> is not connected');
			}
			let html = this.#editor.getHTML();
			html = html.replaceAll('<p></p>', '');
			return html;
		}

		// HTMLモードの場合、textareaから値を取得
		return this.#textarea.value;
	}

	set value(value: string) {
		if (!this.#textarea) {
			throw new ReferenceError('<bge-wysiwyg> is not connected');
		}

		// text-onlyモードの場合
		if (this.mode === 'text-only') {
			this.#textOnlyMode?.setValue(
				value,
				this.shadowRoot!,
				this.#structureChangeMessage,
				this.#previewStyle?.textContent ?? null,
			);
			return;
		}

		// HTMLモードの場合は常にネイティブsetterを使用
		if (this.mode === 'html') {
			this.#textareaDescriptor?.set?.call(this.#textarea, value);
			return;
		}

		// 初期化中、または初回の値設定時（現在の値が空）で、エディタが存在する場合、構造変更をチェック
		const isFirstValueSet = !this.#textarea.value || this.#textarea.value.trim() === '';
		const shouldCheckStructure =
			(this.#isInitializing || isFirstValueSet) && this.#editor && value;

		if (shouldCheckStructure) {
			// 渡されたvalueパラメータを使って構造チェック
			const expectedHTML = this.expectHTML(value);
			const isStructureSame = normalizeHtmlStructure(value, expectedHTML);

			if (!isStructureSame) {
				// 構造変更がある場合、HTMLモードに切り替え
				// ネイティブのsetterを使用してTiptapを経由せずに値を設定
				this.#textareaDescriptor?.set?.call(this.#textarea, value);
				this.shadowRoot!.querySelector<HTMLDivElement>(`[data-bge-mode]`)?.setAttribute(
					'data-bge-mode',
					'html',
				);
				this.#setStructureChange(true);
				return;
			}
		}

		// カスタムsetterを呼び出し、Tiptapを経由して値を設定
		this.#textarea.value = value;
	}

	get mode(): BgeMode {
		const modeAttr =
			this.shadowRoot?.querySelector<HTMLDivElement>(`[data-bge-mode]`)?.dataset.bgeMode;
		if (modeAttr === 'html') return 'html';
		if (modeAttr === 'text-only') return 'text-only';
		return 'wysiwyg';
	}

	set mode(mode: BgeMode) {
		if (!this.#editor || !this.#textarea) {
			return;
		}

		// text-onlyモードからの切り替え
		if (this.mode === 'text-only') {
			this.#textOnlyMode?.deactivate();
		}

		// HTMLモードからWysiwygモードに切り替える場合、構造変更をチェック
		if (mode === 'wysiwyg' && this.mode === 'html' && this.#checkStructureChange()) {
			this.#setStructureChange(true);
			return;
		}

		// text-onlyモードに切り替える場合
		if (mode === 'text-only') {
			const currentHTML =
				this.mode === 'wysiwyg'
					? this.#editor.getHTML().replaceAll('<p></p>', '')
					: this.#textarea.value;
			this.#textOnlyMode?.activate(
				this.shadowRoot!,
				currentHTML,
				this.#structureChangeMessage,
				this.#previewStyle?.textContent ?? null,
			);
			return;
		}

		this.shadowRoot!.querySelector<HTMLDivElement>(`[data-bge-mode]`)?.setAttribute(
			'data-bge-mode',
			mode,
		);
		if (mode === 'wysiwyg') {
			this.#editor.commands.setContent(this.#textarea.value);
			this.#setStructureChange(false);
		} else if (!this.#isInitializing) {
			this.#setStructureChange(this.#checkStructureChange());
		}
		this.#updateStructureChangeMessage();
	}

	get editor() {
		if (!this.#editor) {
			throw new ReferenceError('<bge-wysiwyg> is not connected');
		}

		return this.#editor;
	}

	get hasStructureChange(): boolean {
		return this.#hasStructureChange;
	}

	constructor() {
		super();

		this.attachShadow({ mode: 'open' });

		if (!this.shadowRoot) {
			throw new Error('Not supported shadow DOM');
		}
	}

	[Symbol.dispose](): void {
		this.#disposables?.dispose();
	}
	/**
	 * `indentListItem()` が本文を変えられるか。ツールバーの状態計算
	 * （`getCurrentEditorState`）が無効表示に使う。`toggle*` などの操作メソッドと同様、
	 * `docs/API.md` には載せない。
	 * @internal
	 * @example
	 * element.canIndentListItem(); // 2 つ目以降の項目にカーソルがあれば true
	 */
	canIndentListItem() {
		return canIndentListItem(this.editor);
	}
	/**
	 * `outdentListItem()` が本文を変えられるか。`canIndentListItem()` と同じく
	 * ツールバーの状態計算が使い、`docs/API.md` には載せない。
	 * @internal
	 * @example
	 * element.canOutdentListItem(); // 入れ子の項目にカーソルがあれば true
	 */
	canOutdentListItem() {
		return canOutdentListItem(this.editor);
	}
	connectedCallback() {
		// DOM移動（disconnect直後のreconnect）の場合、旧リソースを同期的に
		// 破棄してから最新の値で再初期化する。iframeは切断された時点で
		// ブラウジングコンテキストが破棄されるため、エディタ状態
		// （undo履歴等）の温存はできない。dispose時にlight DOMへ現在値を
		// 書き戻すため、コンテンツ自体は再初期化後も保持される
		this.#disposables?.dispose();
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
			// 同一タスク内で再接続された場合は何もしない
			// （connectedCallbackが既にdisposeしているか、破棄不要）
			if (!this.isConnected) {
				disposables?.dispose();
			}
		});
	}

	/**
	 * tiptapのwysiwygが出力するであろうHTMLをレンダリングせずに文字列で返す
	 * @param html 変換対象のHTML文字列
	 * @returns 変換後のHTML文字列
	 */
	expectHTML(html: string): string {
		if (!this.#editor) {
			throw new ReferenceError('<bge-wysiwyg> is not connected');
		}

		const originalContent = this.#editor.getHTML();
		this.#isExpectingHTML = true;
		this.#editor.commands.setContent(html);
		const result = this.#editor.getHTML().replaceAll('<p></p>', '');
		this.#editor.commands.setContent(originalContent);
		this.#isExpectingHTML = false;
		return result;
	}
	/**
	 * リスト項目を字下げする（直前の項目の入れ子にする）。リストの中の Tab は
	 * フォーカスの移動に使うため、字下げは `Mod-]` とこのメソッドで行う。
	 * @example
	 * element.indentListItem(); // 「二つ目」が「一つ目」の入れ子になる
	 */
	indentListItem() {
		this.editor.chain().focus().sinkListItem('listItem').run();
	}
	isActive(name: string) {
		return this.editor.isActive(name) ?? false;
	}
	/**
	 * リスト項目を字上げする。最上位の項目はリストの外に出さず、何もしない。
	 * @example
	 * element.outdentListItem(); // 入れ子の項目が 1 段浅くなる
	 */
	outdentListItem() {
		if (!canOutdentListItem(this.editor)) {
			return;
		}
		this.editor.chain().focus().liftListItem('listItem').run();
	}
	setImage(options: { src: string; alt?: string; title?: string }) {
		this.editor.chain().focus().setImage(options).run();
	}
	setStyle(css: string) {
		if (!this.#previewStyle) {
			throw new ReferenceError('<bge-wysiwyg> is not connected');
		}

		this.#previewStyle.textContent = editorContentStyles(css);
	}
	syncWysiwygToTextarea() {
		// expectHTML実行中は同期しない
		if (this.#isExpectingHTML) {
			return;
		}

		// HTMLモードの場合は同期しない（textareaの値が正しい値）
		if (this.mode === 'html') {
			return;
		}

		let html = this.editor.getHTML();
		html = html.replaceAll('<p></p>', '');
		this.#setToTextarea(html);
	}
	toggleAlign(alignment: 'start' | 'center' | 'end') {
		this.editor.chain().focus().toggleAlign(alignment).run();
	}
	toggleBlockquote() {
		this.editor.chain().focus().toggleBlockquote().run();
	}
	toggleBold() {
		this.editor.chain().focus().toggleBold().run();
	}
	toggleBulletList() {
		this.editor.chain().focus().toggleBulletList().run();
	}
	toggleButtonLikeLink(options?: { href: string }) {
		this.editor.chain().focus().toggleButtonLikeLink(options).run();
	}
	toggleCode() {
		this.editor.chain().focus().toggleCode().run();
	}
	toggleFlexBox() {
		this.editor.chain().focus().toggleFlexBox().run();
	}
	toggleHeading(level: 1 | 2 | 3 | 4 | 5 | 6) {
		this.editor.chain().focus().toggleHeading({ level }).run();
	}
	toggleItalic() {
		this.editor.chain().focus().toggleItalic().run();
	}
	toggleLink(options?: { href: string }) {
		this.editor.chain().focus().toggleLink(options).run();
	}
	toggleNote() {
		this.editor.chain().focus().toggleNote().run();
	}

	toggleOrderedList() {
		this.editor.chain().focus().toggleOrderedList().run();
	}
	toggleStrike() {
		this.editor.chain().focus().toggleStrike().run();
	}
	toggleSubscript() {
		this.editor.chain().focus().toggleSubscript().run();
	}
	toggleSuperscript() {
		this.editor.chain().focus().toggleSuperscript().run();
	}
	toggleUnderline() {
		this.editor.chain().focus().toggleUnderline().run();
	}
	#checkStructureChange(): boolean {
		if (!this.#editor || !this.#textarea || this.mode !== 'html') {
			return false;
		}

		const expectedHTML = this.expectHTML(this.#textarea.value);
		const isStructureSame = normalizeHtmlStructure(this.#textarea.value, expectedHTML);

		return !isStructureSame;
	}
	#initialize(): void {
		if (!this.shadowRoot) {
			throw new Error('Not supported shadow DOM');
		}

		const stack = new DisposableStack();
		this.#disposables = stack;

		// 再接続時にセッション状態をリセットする
		this.#isInitializing = true;
		this.#hasStructureChange = false;
		this.#isExpectingHTML = false;

		// フィールドのnull化はdispose時に最後に実行する（他のdispose処理が
		// フィールドを参照できるようにするため、スタックの先頭で登録する）
		stack.defer(() => {
			this.#editor = null;
			this.#editorRoot = null;
			this.#previewStyle = null;
			this.#structureChangeMessage = null;
			this.#textarea = null;
			this.#textareaDescriptor = null;
			this.#textOnlyMode = null;
		});

		const abortController = new AbortController();
		stack.defer(() => {
			abortController.abort();
		});

		const initialValue = this.innerHTML;
		const label = this.getAttribute('label') ?? '内容';
		const itemName = this.getAttribute('item-name');
		const messageId = `bge-structure-change-message-${Math.random().toString(36).slice(2, 11)}`;

		// 構造変更はエラーではなく状態なので、割り込むrole="alert"ではなくpoliteなrole="status"で伝える。
		// ライブリージョンはDOMに常駐させ、文言の挿入・除去で表示を切り替える（display:noneの
		// 切り替えだとライブリージョンごとアクセシビリティツリーから外れ、読み上げが不安定になるため）
		this.shadowRoot.innerHTML = `<div data-bge-mode="wysiwyg"><iframe></iframe><textarea aria-label="${label} HTML"></textarea><div id="${messageId}" role="status" data-bge-structure-change-message></div></div>`;

		const preview = this.shadowRoot.querySelector('iframe');

		if (!preview || !preview.contentWindow || !preview.contentDocument) {
			throw new Error('Not supported iframe in shadow DOM');
		}

		this.#editorRoot = preview.contentDocument.createElement('div');
		preview.contentDocument.body.append(this.#editorRoot);
		this.#previewStyle = preview.contentDocument.createElement('style');
		preview.contentDocument.head.append(this.#previewStyle);
		const textarea = this.shadowRoot.querySelector('textarea');
		const controlUIStyle = document.createElement('style');
		this.shadowRoot.append(controlUIStyle);
		controlUIStyle.textContent = controlUIStyles;

		preview.contentDocument.body.addEventListener(
			'focusin',
			() => {
				preview.dataset.focusWithin = 'true';
			},
			{ signal: abortController.signal },
		);
		preview.contentDocument.body.addEventListener(
			'focusout',
			() => {
				delete preview.dataset.focusWithin;
			},
			{ signal: abortController.signal },
		);

		if (BgeWysiwygElement.wrapperElement) {
			const wrapperElement = createElement(
				BgeWysiwygElement.wrapperElement,
				preview.contentWindow,
			);
			this.#editorRoot.after(wrapperElement);
			wrapperElement.append(this.#editorRoot);
		}

		if (!textarea) {
			throw new Error('Not supported textarea in shadow DOM');
		}

		this.#textarea = textarea;
		this.#structureChangeMessage = this.shadowRoot.querySelector<HTMLDivElement>(
			'[data-bge-structure-change-message]',
		);

		const extensions: Extensions = [
			BgeStarterKit.configure({
				link: {
					HTMLAttributes: {
						target: null,
						rel: null,
					},
				},
			}),
			BgeWysiwygEditorKit,
		];

		if (BgeWysiwygElement.extensions) {
			extensions.push(...BgeWysiwygElement.extensions);
		}

		const editor = new Editor({
			element: this.#editorRoot,
			extensions,
			autofocus: this.hasAttribute('autofocus'),
			onTransaction: ({ editor: currentEditor }) => {
				const data = this.#transaction(currentEditor);
				this.dispatchEvent(
					new CustomEvent('transaction', {
						detail: data,
						bubbles: true,
						composed: true,
					}),
				);
			},
			onUpdate: () => {
				this.syncWysiwygToTextarea();
			},
		});
		this.#editor = editor;
		stack.defer(() => {
			editor.destroy();
		});

		if (itemName) {
			this.#editorRoot.dataset.bgi = itemName;
		}

		this.#textareaDescriptor = Object.getOwnPropertyDescriptor(
			HTMLTextAreaElement.prototype,
			'value',
		)!;

		// Initialize text-only mode controller
		const textOnlyMode = new TextOnlyModeController((html) => {
			this.#setToTextarea(html);
		});
		this.#textOnlyMode = textOnlyMode;
		stack.use(textOnlyMode);

		Object.defineProperty(this.#textarea, 'value', {
			configurable: true,
			get: () => {
				return this.#textareaDescriptor?.get?.call(this.#textarea) ?? '';
			},
			set: (value) => {
				this.#editor?.commands.setContent(value);
			},
		});
		stack.defer(() => {
			Reflect.deleteProperty(textarea, 'value');
		});

		if (initialValue) {
			const expectedHTML = this.expectHTML(initialValue);
			const isStructureSame = normalizeHtmlStructure(initialValue, expectedHTML);

			if (isStructureSame) {
				this.#textarea.value = initialValue;
			} else {
				// 構造変更がある場合、HTMLモードに切り替え
				this.#textareaDescriptor.set?.call(this.#textarea, initialValue);
				this.shadowRoot
					.querySelector<HTMLDivElement>(`[data-bge-mode]`)
					?.setAttribute('data-bge-mode', 'html');
				this.#setStructureChange(true);
			}
		}

		// 初期化完了
		this.#isInitializing = false;

		// HTMLモードでフォーカスアウト時に構造変更をチェック
		this.#textarea.addEventListener(
			'blur',
			() => {
				if (this.mode !== 'html') {
					return;
				}

				this.#setStructureChange(this.#checkStructureChange());
			},
			{ signal: abortController.signal },
		);

		// HTMLモードで入力時に構造変更をチェック（解消された場合に状態を更新）
		this.#textarea.addEventListener(
			'input',
			() => {
				if (this.mode !== 'html') {
					return;
				}

				this.#setStructureChange(this.#checkStructureChange());
			},
			{ signal: abortController.signal },
		);

		// dispose時に現在値をlight DOMへ書き戻す（最初に実行される）。
		// これにより再接続時や移動時の再初期化が最新の内容から始まる
		stack.defer(() => {
			try {
				this.innerHTML = this.value;
			} catch {
				// 値取得不可（既に破棄されたエディタ等）の場合は書き戻しをスキップ
			}
		});
	}

	#setStructureChange(hasChange: boolean): void {
		if (this.#hasStructureChange === hasChange) {
			return;
		}

		this.#hasStructureChange = hasChange;
		this.#updateStructureChangeMessage();
		this.dispatchEvent(
			new CustomEvent('bge:structure-change', {
				detail: { hasStructureChange: hasChange },
				bubbles: true,
				composed: true,
			}),
		);
	}

	#setToTextarea(html: string) {
		if (!this.#textarea || !this.#textareaDescriptor) {
			throw new ReferenceError('<bge-wysiwyg> is not connected');
		}

		this.#textareaDescriptor.set?.call(this.#textarea, html);
	}

	#transaction(_editor: Editor) {
		const data: Transaction = {
			state: getCurrentEditorState(this),
		};

		return data;
	}

	#updateStructureChangeMessage(): void {
		if (!this.#structureChangeMessage) {
			return;
		}

		// 非表示中もaria-describedbyが残ると、隠れた文言が説明として読み上げられてしまうため
		// 表示と同時に付け外しする
		if (this.mode === 'html' && this.#hasStructureChange) {
			this.#structureChangeMessage.textContent = STRUCTURE_CHANGE_MESSAGE;
			this.#textarea?.setAttribute('aria-describedby', this.#structureChangeMessage.id);
		} else {
			this.#structureChangeMessage.textContent = '';
			this.#textarea?.removeAttribute('aria-describedby');
		}
	}

	static extensions: Extensions | null = null;

	static wrapperElement: ElementSeed | null = null;

	static experimentalTextOnlyMode: boolean = false;
}
