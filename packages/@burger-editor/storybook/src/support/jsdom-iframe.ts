/**
 * jsdom で `ContentArea`（iframe に編集領域を描く）を動かすための、テスト専用の補助。
 *
 * ブラウザは、`<iframe>` の `contentWindow.document` に `open()` / `close()` を呼ぶと、空の
 * `<html><head></head><body></body></html>` を作り直す。jsdom は `open()` で文書を空にしたまま
 * 作り直さず、直後に `document.body` が `null` になる。`ContentArea` は `open()` / `close()` の直後に
 * body を読むので、iframe の document の `open()` / `close()` だけ何もしないようにして、
 * about:blank の最初の骨組みを残す。
 *
 * iframe ごとに jsdom の window（と `Document` のプロトタイプ）が別なので、プロトタイプは差し替えられない。
 * `contentWindow` を、`document` を包んだ `Proxy` で返す。
 * @module
 */

const wrappers = new WeakMap<object, Window>();

/**
 *
 * @param target
 * @param property
 */
function bound<T extends object>(target: T, property: string | symbol): unknown {
	const value: unknown = Reflect.get(target, property, target);
	return typeof value === 'function' ? value.bind(target) : value;
}

/**
 *
 * @param doc
 */
function wrapDocument(doc: Document): Document {
	return new Proxy(doc, {
		get(target, property) {
			if (property === 'open') {
				return () => target;
			}
			if (property === 'close') {
				return () => {};
			}
			return bound(target, property);
		},
		set: (target, property, value) => Reflect.set(target, property, value, target),
	});
}

/**
 *
 * @param win
 */
function wrapWindow(win: Window): Window {
	let wrapped = wrappers.get(win);
	if (!wrapped) {
		const doc = wrapDocument(win.document);
		wrapped = new Proxy(win, {
			get(target, property) {
				return property === 'document' ? doc : bound(target, property);
			},
			set: (target, property, value) => Reflect.set(target, property, value, target),
		});
		wrappers.set(win, wrapped);
	}
	return wrapped;
}

/**
 * iframe の `contentWindow` を、`document.open()` / `close()` が骨組みを消さないものにする
 * @returns 元に戻す関数
 */
export function keepIframeDocumentSkeleton() {
	const original = Object.getOwnPropertyDescriptor(
		HTMLIFrameElement.prototype,
		'contentWindow',
	);
	if (!original?.get) {
		throw new Error('HTMLIFrameElement.prototype.contentWindow is not found');
	}
	const getter = original.get;
	Object.defineProperty(HTMLIFrameElement.prototype, 'contentWindow', {
		configurable: true,
		get(this: HTMLIFrameElement) {
			const win = getter.call(this) as Window | null;
			return win ? wrapWindow(win) : win;
		},
	});
	return () => {
		Object.defineProperty(HTMLIFrameElement.prototype, 'contentWindow', original);
	};
}
