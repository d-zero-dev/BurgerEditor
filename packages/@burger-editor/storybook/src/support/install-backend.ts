import type { FakeBackend } from './fake-backend.js';

/**
 * 管理画面の通信先を、`FakeBackend` に差し替える。
 * @module
 */

/**
 * `FakeBackend` を、client が使う 2 つの通信手段（jQuery の `$.ajax` と `XMLHttpRequest`）に差し込む。
 * バックエンドが答えない URL は、本物の通信にそのまま流す。
 * @param backend
 * @returns 差し込みを外す関数
 */
export function installBackend(backend: FakeBackend) {
	const uninstallAjax = installAjax(backend);
	const uninstallXhr = installXhr(backend);
	return () => {
		uninstallAjax();
		uninstallXhr();
	};
}

/**
 * `$.ajax` の本文（フォーム形式に直された文字列）から、削除で使う `file` を取り出す
 * @param data
 */
function parseForm(data: unknown): { file?: string } {
	if (typeof data !== 'string') {
		return {};
	}
	const file = new URLSearchParams(data).get('file');
	return file === null ? {} : { file };
}

/** 偽の応答で呼ぶ `on*` ハンドラのプロパティ */
const FAKE_HANDLERS: ReadonlySet<string> = new Set([
	'onload',
	'onreadystatechange',
	'onloadend',
]);

/** 今答えるバックエンド。`$.ajaxTransport` は外せないので、1 度だけ登録して、中身を差し替える */
let ajaxBackend: FakeBackend | undefined;
let ajaxTransportRegistered = false;

/**
 * 一覧と削除（`$.ajax`）
 * @param backend
 */
function installAjax(backend: FakeBackend) {
	ajaxBackend = backend;
	if (!ajaxTransportRegistered) {
		ajaxTransportRegistered = true;
		$.ajaxTransport('+*', (options) => {
			if (!ajaxBackend || typeof options.url !== 'string') {
				return;
			}
			const response = ajaxBackend.handle({
				method: (options.type ?? 'GET').toUpperCase(),
				url: options.url,
				data: parseForm(options.data),
			});
			if (!response) {
				return;
			}
			return {
				send(_headers, complete) {
					// 本物の通信と同じく、呼び出しの後に非同期で完了する
					setTimeout(() => {
						const ok = response.status >= 200 && response.status < 300;
						complete(response.status, ok ? 'success' : 'error', { text: response.body });
					}, 0);
				},
				abort() {
					// 即時に答えるので、中断するものが無い
				},
			};
		});
	}
	return () => {
		if (ajaxBackend === backend) {
			ajaxBackend = undefined;
		}
	};
}

/**
 * CSRF トークンの取得とアップロード（`XMLHttpRequest`）
 * @param backend
 */
function installXhr(backend: FakeBackend) {
	const Native = window.XMLHttpRequest;

	/** 1 回の要求の、偽の応答側 */
	class FakeXhr {
		readyState = 0;
		responseText = '';
		status = 0;
		statusText = '';

		readonly listeners = new Map<string, Set<(event: unknown) => void>>();
		#method = '';
		#url = '';

		addEventListener(type: string, listener: (event: unknown) => void) {
			const set = this.listeners.get(type) ?? new Set();
			set.add(listener);
			this.listeners.set(type, set);
		}
		configure(method: string, url: string) {
			this.#method = method;
			this.#url = url;
		}

		send(body?: Document | XMLHttpRequestBodyInit | null, self?: unknown) {
			const file =
				body instanceof FormData
					? [...body.values()].find((value): value is File => value instanceof File)
					: undefined;
			const response = backend.handle({
				method: this.#method,
				url: this.#url,
				...(file ? { file } : {}),
			});
			if (!response) {
				// `handles()` が true の URL に `handle()` が答えないのは、バックエンドの不具合
				throw new Error(`backend handles ${this.#url} but gave no response`);
			}
			setTimeout(() => {
				this.readyState = 4;
				this.status = response.status;
				this.statusText = response.status === 200 ? 'OK' : '';
				this.responseText = response.body;
				// client が使うのは `load` だけだが、本物と同じ順に主なイベントを起こす
				for (const type of ['readystatechange', 'load', 'loadend']) {
					for (const listener of this.listeners.get(type) ?? []) {
						listener({ target: self });
					}
				}
			}, 0);
		}
	}

	const Patched = function (this: unknown) {
		const real = new Native();
		// リスナーは `open()` より前に登録されることがある（`FileUploader`）。どちらに向けるかは
		// `open()` の URL で決まるので、それまでは `FakeXhr` に溜めておき、本物なら移す
		const fake = new FakeXhr();
		let mode: 'undecided' | 'fake' | 'real' = 'undecided';
		const proxy: XMLHttpRequest = new Proxy(real, {
			get(target, property) {
				if (property === 'open') {
					return (method: string, url: string | URL, ...rest: unknown[]) => {
						const href = String(url);
						if (backend.handles(href)) {
							mode = 'fake';
							fake.configure(method, href);
							return;
						}
						mode = 'real';
						for (const [type, listeners] of fake.listeners) {
							for (const listener of listeners) {
								target.addEventListener(type, listener);
							}
						}
						return (target.open as (...args: unknown[]) => void)(method, url, ...rest);
					};
				}
				if (mode !== 'real') {
					switch (property) {
						case 'addEventListener': {
							return fake.addEventListener.bind(fake);
						}
						case 'send': {
							if (mode === 'fake') {
								return (body?: Document | XMLHttpRequestBodyInit | null) =>
									fake.send(body, proxy);
							}
							break;
						}
						case 'readyState':
						case 'status':
						case 'statusText':
						case 'responseText': {
							if (mode === 'fake') {
								return fake[property];
							}
							break;
						}
						case 'response': {
							// `responseType` は既定（テキスト）だけを扱う
							if (mode === 'fake') {
								return fake.responseText;
							}
							break;
						}
						case 'setRequestHeader':
						case 'abort': {
							if (mode === 'fake') {
								return () => {};
							}
							break;
						}
						default: {
							break;
						}
					}
				}
				const value: unknown = Reflect.get(target, property, target);
				return typeof value === 'function' ? value.bind(target) : value;
			},
			set(target, property, value) {
				if (
					mode !== 'real' &&
					typeof property === 'string' &&
					FAKE_HANDLERS.has(property)
				) {
					// `xhr.onload = ...` も `addEventListener` と同じく、`open()` で向き先が決まるまで溜める
					fake.addEventListener(property.slice(2), value as (event: unknown) => void);
					return true;
				}
				return Reflect.set(target, property, value, target);
			},
		});
		return proxy;
	} as unknown as typeof XMLHttpRequest;
	Patched.prototype = Native.prototype;
	Object.assign(Patched, {
		UNSENT: 0,
		OPENED: 1,
		HEADERS_RECEIVED: 2,
		LOADING: 3,
		DONE: 4,
	});

	window.XMLHttpRequest = Patched;
	return () => {
		window.XMLHttpRequest = Native;
	};
}
