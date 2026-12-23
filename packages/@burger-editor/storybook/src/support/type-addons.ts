import type { CkeditorStub } from './ckeditor-stub.js';
import type { GoogleMapsStub } from './google-maps-stub.js';
import type { IBurgerTypeModuleConstructorOption } from '@bge/admin/BgE/BurgerTypeModule.js';
import type { IBurgerTypeContentData } from '@bge/admin/BgE.js';

import * as BgE from '@bge/admin/BgE.js';

import { gallery, table } from './row-addons.js';

/**
 * `bge-` で始まる `name` の入力欄を返す。
 * @param root
 * @param name `bge-` を除いた名前
 * @returns 入力欄。見つからなければ `null`
 */
function field(root: Element, name: string) {
	return root.querySelector<HTMLInputElement | HTMLTextAreaElement>(
		`[name="bge-${name}"]`,
	);
}

/**
 * 入力欄の値を返す。
 * @param root
 * @param name `bge-` を除いた名前
 * @returns 値。入力欄がなければ空文字
 */
function value(root: Element, name: string) {
	return field(root, name)?.value ?? '';
}

/**
 * 入力欄に値を入れる。入力欄がなければ何もしない。
 * @param root
 * @param name `bge-` を除いた名前
 * @param next
 */
function setValue(root: Element, name: string, next: string) {
	const input = field(root, name);
	if (input) input.value = next;
}

/**
 * チェックボックスの状態を変える。入力欄がなければ何もしない。
 * @param root
 * @param name `bge-` を除いた名前
 * @param checked
 */
function setChecked(root: Element, name: string, checked: boolean) {
	const input = field(root, name);
	if (input instanceof HTMLInputElement) input.checked = checked;
}

/**
 * `target` の指定の有無から、リンクの `target` と `rel` の値を決める。
 * @param data 書き換えるデータ
 */
function setLinkTarget(data: IBurgerTypeContentData) {
	data.target = data.target ? '_blank' : '';
	data.rel = data.target ? 'noopener noreferrer' : null;
}

/**
 * ポップアップを使わないときに、リンクの `href` を外す。
 * @param data
 * @param node リンクを含む要素
 */
function removePopupLink(data: IBurgerTypeContentData, node: Element) {
	if (data.popup) return;
	for (const link of node.querySelectorAll('a')) link.removeAttribute('href');
}

/**
 * 画像を読み込み、寸法・`srcset`・遅延読み込みの値を決める。
 * 画像がないときと読み込めないときは、寸法を `auto` にする。
 * @param data 書き換えるデータ
 * @returns 値が決まると解決する Promise
 */
function setImageDimensions(data: IBurgerTypeContentData) {
	return new Promise<void>((resolve) => {
		const image = new Image();
		const path = String(data.path ?? '');
		const scale = data.hr ? 2 : 1;
		const original = /^(.*)(\.(?:jpe?g|gif|png|webp))$/i.exec(path);
		const onError = () => {
			data.width = 'auto';
			data.height = 'auto';
			data.srcset = '';
			resolve();
		};
		if (!path || data.empty === '1') {
			onError();
			return;
		}
		if (original) {
			const [, base, extension] = original;
			image.src = `${base}__org${extension}`;
			data.srcset = `${path}, ${image.src} 2x`;
		} else {
			image.src = path;
			data.srcset = '';
		}
		data.loading = data.lazy ? 'lazy' : 'eager';
		data.decoding = data.lazy ? 'async' : 'auto';
		void image.decode().then(() => {
			data.width = image.naturalWidth / scale;
			data.height = image.naturalHeight / scale;
			resolve();
		}, onError);
	});
}

const image: IBurgerTypeModuleConstructorOption = {
	open(editor, type) {
		setValue(editor.el, 'imported', '1');
		const data = type.export();
		if (data.loading === 'eager' && data.decoding === 'auto')
			setChecked(editor.el, 'lazy', false);
	},
	beforeChange: setImageDimensions,
	change: (data, type) => removePopupLink(data, type.el),
};

/**
 * 古い版のデータの `type` を `kind` に移す設定を作る。
 * @param version この版より古いデータを移行する
 * @param prefix `type` の値から取り除く接頭辞
 * @param fallback `kind` が空のときの値
 * @returns 移行の処理だけを持つ設定
 */
function migrateKind(
	version: string,
	prefix: string,
	fallback: string,
): IBurgerTypeModuleConstructorOption {
	return {
		migrate(type) {
			const data = type.export();
			if (BgE.versionCheck.lt(type.version, version)) {
				if (typeof data.type === 'string' && data.type) {
					data.kind = data.type.replace(prefix, '');
					delete data.type;
				}
				data.kind ||= fallback;
			}
			return data;
		},
	};
}

const fallbackVideoTitle = 'YouTube動画';
const modules: Record<string, IBurgerTypeModuleConstructorOption> = {
	Button: migrateKind('2.13.0', 'bgt-btn--', 'link'),
	Ckeditor: {
		open(editor) {
			const input = editor.el.querySelector<HTMLTextAreaElement>('[name="bge-ckeditor"]');
			if (!input) return;
			if (input.value === '本文を入力してください') input.value = '';
			const { CKEDITOR } = globalThis as unknown as { CKEDITOR: CkeditorStub };
			CKEDITOR.replace(input);
		},
	},
	DownloadFile: {
		open(editor, type) {
			setValue(editor.el, 'imported', '1');
			setChecked(editor.el, 'download', !!type.export().download);
		},
		beforeChange(data) {
			data.download = data.download ? data.name || data.path : null;
		},
	},
	Embed: {
		open(editor) {
			setValue(
				editor.el,
				'embed-code',
				BgE.Util.base64decode(value(editor.el, 'embed-code')),
			);
		},
		beforeChange(data) {
			data['embed-code'] = BgE.Util.base64encode(String(data['embed-code'] ?? ''));
		},
	},
	Gallery: gallery,
	GoogleMaps: {
		open(editor) {
			const { google } = globalThis as unknown as { google: GoogleMapsStub };
			const node = editor.el.querySelector<HTMLElement>('.bge-gmap');
			if (!node) return;
			const center = new google.maps.LatLng(
				+value(editor.el, 'lat'),
				+value(editor.el, 'lng'),
			);
			const zoom = +value(editor.el, 'zoom');
			new google.maps.Map(node, { center, zoom });
			editor.el.querySelector('[name="bge-search-button"]')?.addEventListener(
				'click',
				(event) => {
					event.preventDefault();
					alert(
						'住所から場所を特定できませんでした。最初にビル名などを省略し、番地までの検索などでお試しください。',
					);
				},
				{ signal: editor.signal },
			);
		},
		beforeExtract(editor) {
			setValue(
				editor.el,
				'url',
				`//maps.apple.com/?q=${+value(editor.el, 'lat')},${+value(editor.el, 'lng')}`,
			);
		},
		change(_, type) {
			const root = type.el;
			const lat = root.querySelector<HTMLElement>('[data-lat]')?.dataset.lat ?? '';
			const lng = root.querySelector<HTMLElement>('[data-lng]')?.dataset.lng ?? '';
			const zoom = root.querySelector<HTMLElement>('[data-zoom]')?.dataset.zoom ?? '';
			const { width, height } = root.getBoundingClientRect();
			const params = new URLSearchParams([
				['center[]', lat],
				['center[]', lng],
				['zoom', zoom],
				['size', `${Math.floor(width) || 640}x${Math.floor(height) || 400}`],
				['markers', `color:red|color:red|${lat},${lng}`],
				['key', BgE.googleMapsApiKey],
			]);
			root
				.querySelector('img')
				?.setAttribute('src', `//maps.google.com/maps/api/staticmap?${params}`);
		},
		migrate(type) {
			const data = type.export();
			if (BgE.versionCheck.lt(type.version, '2.10.0')) {
				data.url = `//maps.apple.com/?q=${data.lat},${data.lng}`;
			}
			return data;
		},
		isDisable: () =>
			BgE.googleMapsApiKey
				? ''
				: 'Google Maps APIキーが登録されていないため、利用できません。\n「システム設定」からAPIキーを登録することができます。',
	},
	Hr: migrateKind('2.12.0', 'bgt-hr--', 'primary'),
	Image: image,
	ImageLink: {
		open: image.open,
		beforeChange(data) {
			setLinkTarget(data);
			return setImageDimensions(data);
		},
	},
	Table: table,
	TitleH2: {},
	TitleH3: {},
	TrimmedImage: { change: (data, type) => removePopupLink(data, type.el) },
	TrimmedImageLink: {
		beforeChange: setLinkTarget,
		change(_, type) {
			const target = type.el.querySelector<HTMLInputElement>(
				'.bge-trimmed-image-link-target',
			)?.value;
			type.el
				.querySelector('.bge-trimmed-image-link-a')
				?.setAttribute('target', target === '1' ? '_blank' : '_self');
		},
	},
	Youtube: {
		open(editor, type) {
			const root = editor.el;
			if (type.export().title === fallbackVideoTitle) setValue(root, 'title', '');
			const update = () => {
				const id = BgE.Util.parseYTId(value(root, 'id'));
				const url = `//www.youtube.com/embed/${id}?rel=0&loop=1&autoplay=1&autohide=1&start=0`;
				const preview = root.querySelector<HTMLIFrameElement>('.bge-youtube-preview');
				if (preview) {
					preview.src = url;
					root.append(preview);
				}
				setValue(root, 'url', url);
				setValue(root, 'thumb', `//img.youtube.com/vi/${id}/mqdefault.jpg`);
			};
			for (const event of ['change', 'input'])
				field(root, 'id')?.addEventListener(event, update, { signal: editor.signal });
			update();
		},
		beforeChange(data) {
			data.id = BgE.Util.parseYTId(String(data.id ?? ''));
			data.title ||= fallbackVideoTitle;
		},
	},
};

/** Storybook のフォームに対応するタイプモジュールを登録する。 */
export function registerStorybookTypes() {
	for (const [name, options] of Object.entries(modules)) {
		if (!Object.hasOwn(BgE.modules, name)) BgE.registerTypeModule(name, options);
	}
}
