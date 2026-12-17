/**
 * CKEditor 4 の代役。
 *
 * `ckeditor` タイプの `init.js` は、ダイアログを開くたびに `CKEDITOR.dtd` / `config` / `stylesSet` を
 * 設定して `CKEDITOR.replace()` で `<textarea>` をエディタにする。CKEditor 4 の無償版は更新が止まっていて、
 * 既知の脆弱性を持つ版を依存に入れられないので、その API の形だけを持つ代役にする。
 * `<textarea>` はそのまま残り、書き込んだ HTML が保存される（リッチテキストのツールバーは出ない）。
 * @module
 */

interface StubEditor {
	updateElement(): void;
	getData(): string;
}

/** `window.CKEDITOR` の形のうち、`init.js` が触る部分 */
export interface CkeditorStub {
	dtd: { a: Record<string, number>; $removeEmpty: Record<string, boolean> };
	config: Record<string, unknown>;
	stylesSet: { get(name: string): unknown; add(name: string, set: unknown): void };
	replace(element: HTMLTextAreaElement, config?: unknown): StubEditor;
}

/** 代役であることを伝える注記の class */
export const CKEDITOR_STUB_NOTE_CLASS = 'bge-storybook-ckeditor-stub-note';

/**
 * `window.CKEDITOR` に代役を置く
 */
export function installCkeditorStub() {
	const styles = new Map<string, unknown>();
	const stub: CkeditorStub = {
		dtd: { a: {}, $removeEmpty: {} },
		config: {},
		stylesSet: {
			get: (name) => styles.get(name),
			add(name, set) {
				styles.set(name, set);
			},
		},
		replace(element) {
			if (!element.previousElementSibling?.classList.contains(CKEDITOR_STUB_NOTE_CLASS)) {
				const note = document.createElement('p');
				note.className = CKEDITOR_STUB_NOTE_CLASS;
				note.style.cssText = 'margin: 0 0 4px; font-size: 12px; color: #666;';
				note.textContent =
					'CKEditor 4 はこの Storybook では textarea の代役です（HTML を直接編集できます）。';
				element.before(note);
			}
			// 本物は textarea を隠して編集領域を出す。代役は textarea を編集領域として広げる
			// （代入ではなく個別に設定する。ダイアログを開くたびに呼ばれるので、追記だと style が増え続ける）
			element.style.setProperty('width', '100%');
			element.style.setProperty('box-sizing', 'border-box');
			element.style.setProperty('min-height', '24em');
			return {
				updateElement() {
					// textarea が直接の入力欄なので、書き戻すものが無い
				},
				getData: () => element.value,
			};
		},
	};
	(globalThis as unknown as { CKEDITOR: CkeditorStub }).CKEDITOR = stub;
	return stub;
}
