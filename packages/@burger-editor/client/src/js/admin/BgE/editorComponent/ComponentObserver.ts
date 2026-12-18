import type EditorComponent from './EditorComponent.js';
import type { IFileUploaderResponse } from './FileUploader.js';

/** EditorComponent 間で発行されるイベント名とペイロード型の定義 */
export interface Actions {
	'bge-file-listup': string;
	'bge-file-select': { path: string; isEmpty: boolean };
	'bge-file-upload-error': string;
	'bge-file-upload-complete': IFileUploaderResponse;
	'bge-file-delete-success': null;
	'bge-file-delete-error': string;
	'bge-multi-field-add': { path: string; isEmpty: boolean };
	'bge-file-search': null;
}

/** ダイアログ内のコンポーネントだけに同期的に通知する。 */
export default class ComponentObserver {
	#events = new EventTarget();
	#listeners = new AbortController();

	/**
	 * 通知する。その名前に登録された処理を、登録した順に同期的に呼ぶ
	 * @param name 通知の名前
	 * @param payload 処理に渡す値
	 */
	notify<Name extends keyof Actions>(name: Name, payload: Actions[Name]) {
		this.#events.dispatchEvent(new CustomEvent(name, { detail: payload }));
	}

	/**
	 * `on()` で登録した処理をすべて外す。タイプ編集ダイアログを閉じるときに呼ばれる
	 */
	off() {
		this.#listeners.abort();
		this.#listeners = new AbortController();
	}

	/**
	 * 通知を受け取る処理を登録する。タイプ編集ダイアログを閉じると（`off()`）外れるので、ダイアログを開くたびに登録する
	 * @param name 通知の名前
	 * @param listener 通知の値を受け取る処理
	 * @param context `listener` を呼ぶときの `this`
	 * @example
	 * ```js
	 * BgE.componentObserver.on('bge-file-upload-complete', (result) => console.log(result.data), null);
	 * ```
	 */
	on<Name extends keyof Actions>(
		name: Name,
		listener: (payload: Actions[Name]) => void,
		context: EditorComponent,
	) {
		this.#events.addEventListener(
			name,
			(event) => listener.call(context, (event as CustomEvent<Actions[Name]>).detail),
			{ signal: this.#listeners.signal },
		);
	}
}
