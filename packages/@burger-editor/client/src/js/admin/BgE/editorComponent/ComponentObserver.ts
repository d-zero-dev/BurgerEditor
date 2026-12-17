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

	notify<Name extends keyof Actions>(name: Name, payload: Actions[Name]) {
		this.#events.dispatchEvent(new CustomEvent(name, { detail: payload }));
	}

	off() {
		this.#listeners.abort();
		this.#listeners = new AbortController();
	}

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
