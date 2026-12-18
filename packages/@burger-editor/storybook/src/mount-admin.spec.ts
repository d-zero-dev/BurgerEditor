import type { IBurgerTypeModuleConstructorOption } from '@bge/admin/BgE/BurgerTypeModule.js';
import type * as BgEModule from '@bge/admin/BgE.js';

import { afterAll, afterEach, beforeAll, describe, expect, test, vi } from 'vitest';

import { loadFixtureSource, loadFixtures } from './fixtures-loader.js';
import { mountAdmin, unmountAdmin } from './mount-admin.js';
import { API_URLS } from './support/fake-backend.js';
import { installGlobals } from './support/globals.js';
import { installBackend } from './support/install-backend.js';
import { keepIframeDocumentSkeleton } from './support/jsdom-iframe.js';
import { createSampleBackend } from './support/sample-backend.js';

const fixtures = loadFixtures();

let root: HTMLElement;
let restoreIframe: () => void;
let uninstallBackend: () => void;

const stylesheets = [
	'/css/admin/burger_editor.css',
	'/css/bge_style_default.css',
	'/css/bge_style.css',
];

/** 毎回渡す設定。baserCMS の版は、写した素材の版 */
const base = { stylesheets, cmsVersion: loadFixtureSource().ref };

/**
 *
 * @param options
 */
async function mount(options: Partial<Parameters<typeof mountAdmin>[2]> = {}) {
	root = document.createElement('div');
	document.body.append(root);
	await mountAdmin(root, fixtures, { ...base, ...options });
	return root;
}

/**
 *
 */
function frameDocument() {
	const frame = root.querySelector<HTMLIFrameElement>('#ValueArea iframe');
	return frame?.contentWindow?.document;
}

/**
 *
 */
function config() {
	return JSON.parse(root.querySelector('#bge-config')!.textContent);
}

beforeAll(() => {
	// jsdom は HTMLDialogElement の表示メソッドを実装していない。
	window.HTMLDialogElement.prototype.show ??= function () {
		this.open = true;
	};
	window.HTMLDialogElement.prototype.showModal ??=
		window.HTMLDialogElement.prototype.show;
	window.HTMLDialogElement.prototype.close ??= function () {
		this.open = false;
	};
	restoreIframe = keepIframeDocumentSkeleton();
	installGlobals();
	uninstallBackend = installBackend(createSampleBackend());
	vi.spyOn(console, 'info').mockImplementation(() => {});
});

afterEach(async () => {
	unmountAdmin();
	root.remove();
	sessionStorage.clear();
	const BgE = await import('@bge/admin/BgE.js');
	BgE.registerHooks({});
});

afterAll(() => {
	uninstallBackend();
	vi.restoreAllMocks();
	restoreIframe();
});

describe('mountAdmin', () => {
	test('初期コンテンツのブロックが、iframe の #bge-content に入る', async () => {
		await mount({ content: fixtures.blocks.hr });
		await vi.waitFor(() => {
			expect(
				frameDocument()?.querySelectorAll('#bge-content [data-bgb="hr"]'),
			).toHaveLength(1);
		});
	});

	test('空なら、初期挿入ボタンだけが表示される', async () => {
		await mount();
		const doc = frameDocument();
		expect(doc?.querySelector('#bge-content')?.children).toHaveLength(0);
		expect(doc?.querySelectorAll('.nodata-button button.insert_after')).toHaveLength(1);
	});

	test('設定 JSON を #bge-config に埋め込む', async () => {
		await mount();
		expect(config()).toMatchObject({
			cmsVersion: loadFixtureSource().ref,
			api: {},
			utility: { googleMapsApiKey: '', mainFieldId: 'BgeMainField', draftFieldId: null },
		});
		expect(Object.keys(config().types).toSorted()).toEqual(
			Object.keys(fixtures.inputs).toSorted(),
		);
	});

	test('api と cmsVersion を渡せる', async () => {
		await mount({ api: API_URLS, cmsVersion: '5.4.9' });
		expect(config().cmsVersion).toBe('5.4.9');
		expect(config().api).toEqual(API_URLS);
	});

	test('ブロックのテンプレートとタイプ編集フォームとパネルを、ヘルパーと同じ id の要素に入れる', async () => {
		await mount();
		expect(root.querySelectorAll('#DefaultBlock > [data-bgb]')).toHaveLength(48);
		expect(root.querySelectorAll('#InputArea > [class^="Type"]')).toHaveLength(15);
		// ダイアログは `body` 直下へ移る
		expect(document.querySelectorAll('#PanelArea li[data-bge-block]')).toHaveLength(48);
	});

	test('編集ダイアログで入力した内容を保存できる', async () => {
		await mount({ content: fixtures.blocks.title });
		const BgE = await import('@bge/admin/BgE.js');
		frameDocument()?.querySelector<HTMLElement>('#bge-content [data-bgt]')?.click();
		expect(document.querySelector('dialog[open]:has(#ContentsEditArea)')).not.toBeNull();
		const title =
			BgE.typeEditorDialog.el.querySelector<HTMLInputElement>('input[name^="bge-"]')!;
		title.value = 'Storybook の見出し';
		await BgE.typeEditorDialog.complete();
		BgE.save();
		expect(root.querySelector<HTMLInputElement>('#BgeMainField')?.value).toContain(
			'Storybook の見出し',
		);
	});

	test('表の行を追加し、行番号と入力値を更新できる', async () => {
		await mount({ content: fixtures.blocks.table });
		const BgE = await import('@bge/admin/BgE.js');
		frameDocument()
			?.querySelector<HTMLElement>('#bge-content [data-bgt="table"]')
			?.click();
		const { el } = BgE.typeEditorDialog;
		const body = el.querySelector('[data-bge-table-input] tbody')!;
		const before = body.children.length;
		body.querySelector<HTMLElement>('[data-bge-event="click:addRow"]')!.click();
		expect(body.children).toHaveLength(before + 1);
		const first = body.querySelector<HTMLTextAreaElement>('[name="bge-td-0"]')!;
		const next = body.querySelector<HTMLTextAreaElement>('[name="bge-td-1"]')!;
		first.value = '先頭';
		next.value = '次';
		body.querySelector<HTMLElement>('[data-bge-event="click:replaceRow"]')!.click();
		expect([first.value, next.value]).toEqual(['次', '先頭']);
		await BgE.typeEditorDialog.complete();
		expect(BgE.getCurrentContent()).toContain('先頭');
	});

	test('ギャラリーに選択した画像を追加できる', async () => {
		await mount({ content: fixtures.blocks.gallery, api: API_URLS });
		const BgE = await import('@bge/admin/BgE.js');
		frameDocument()
			?.querySelector<HTMLElement>('#bge-content [data-bgt="gallery"]')
			?.click();
		const { el } = BgE.typeEditorDialog;
		const list = el.querySelector('[data-bge-list]')!;
		const before = list.children.length;
		await vi.waitFor(() => {
			expect(el.querySelector('.bg-upload-file[data-bge-empty="0"]')).not.toBeNull();
		});
		el.querySelector<HTMLElement>('.bg-upload-file[data-bge-empty="0"]')!.click();
		el.querySelector<HTMLElement>('[data-bge-class="MultiFieldSelector"]')!.click();
		expect(list.children).toHaveLength(before + 1);
		expect(
			list.lastElementChild?.querySelector<HTMLInputElement>('[name="bge-path"]')?.value,
		).toBeTruthy();
	});

	test('全タイプの Storybook 用モジュールが登録される', async () => {
		await mount();
		const BgE = await import('@bge/admin/BgE.js');
		expect(Object.keys(BgE.modules).toSorted()).toEqual(
			[
				'Button',
				'Ckeditor',
				'DownloadFile',
				'Embed',
				'Gallery',
				'GoogleMaps',
				'Hr',
				'Image',
				'ImageLink',
				'Table',
				'TitleH2',
				'TitleH3',
				'TrimmedImage',
				'TrimmedImageLink',
				'Youtube',
			].toSorted(),
		);
	});

	test('下書きを使うと、#DraftArea とタブが作られる', async () => {
		await mount({ draft: true });
		expect(root.querySelector('#DraftArea')).not.toBeNull();
		expect(root.querySelector('#CbeHonkouBtn')).not.toBeNull();
		expect(root.querySelector('#CbeSoukouBtn')).not.toBeNull();
		expect(config().utility.draftFieldId).toBe('BgeDraftField');
	});

	test('下書きに文字列を渡すと、下書きの初期コンテンツになる', async () => {
		await mount({ draft: fixtures.blocks.title });
		expect(root.querySelector('#BgeDraftField')).not.toBeNull();
		await vi.waitFor(() => {
			expect(root.querySelector('#DraftArea iframe')?.ownerDocument).toBeDefined();
		});
		expect(
			root.querySelector<HTMLInputElement>('#BgeDraftField')?.getAttribute('value'),
		).toContain('data-bgb="title"');
	});

	test('下書きを使わなければ、#DraftArea は無い', async () => {
		await mount();
		expect(root.querySelector('#DraftArea')).toBeNull();
	});

	test('下書きを使わなくても、ブロックにマウスを載せると、ブロックメニューが出る', async () => {
		await mount({ content: fixtures.blocks.hr });
		await vi.waitFor(() => {
			expect(
				frameDocument()?.querySelectorAll('#bge-content [data-bgb="hr"]'),
			).toHaveLength(1);
		});
		const doc = frameDocument()!;
		const menu = doc.querySelector<HTMLElement>('[data-bge="bgb-menu"]')!;
		expect(menu.hidden).toBe(true);
		doc.querySelector('#bge-content [data-bgb="hr"]')!.dispatchEvent(
			new (doc.defaultView as Window & typeof globalThis).MouseEvent('mousemove', {
				bubbles: true,
			}),
		);
		await vi.waitFor(() => {
			expect(menu.hidden).toBe(false);
		});
	});

	test('下書きを使わなくても、ブロックからマウスが離れると、ブロックメニューが隠れる', async () => {
		await mount({ content: fixtures.blocks.hr });
		await vi.waitFor(() => {
			expect(
				frameDocument()?.querySelectorAll('#bge-content [data-bgb="hr"]'),
			).toHaveLength(1);
		});
		const doc = frameDocument()!;
		const MouseEventInFrame = (doc.defaultView as Window & typeof globalThis).MouseEvent;
		const menu = doc.querySelector<HTMLElement>('[data-bge="bgb-menu"]')!;
		const block = doc.querySelector('#bge-content [data-bgb="hr"]')!;
		block.dispatchEvent(new MouseEventInFrame('mousemove', { bubbles: true }));
		await vi.waitFor(() => {
			expect(menu.hidden).toBe(false);
		});
		block.dispatchEvent(new MouseEventInFrame('mouseout', { bubbles: true }));
		await vi.waitFor(() => {
			expect(menu.hidden).toBe(true);
		});
	});

	test('下書きありでマウントした直後（タブを切り替える前）の現在の編集領域は、本稿', async () => {
		await mount({ draft: true });
		const BgE = await import('@bge/admin/BgE.js');
		expect(BgE.currentContentArea.getNode()).toBe(root.querySelector('#ValueArea'));
	});

	test('下書きありの後に下書きなしでマウントし直すと、前の下書きの領域へは保存しない', async () => {
		await mount({ draft: true });
		const previousDraftField = root.querySelector<HTMLInputElement>('#BgeDraftField')!;
		unmountAdmin();
		root.remove();
		previousDraftField.value = 'untouched';
		await mount({ content: fixtures.blocks.hr });
		const BgE = await import('@bge/admin/BgE.js');
		BgE.save();
		expect(root.querySelector<HTMLInputElement>('#BgeMainField')?.value).toContain(
			'data-bgb="hr"',
		);
		expect(previousDraftField.value).toBe('untouched');
	});

	test('下書きありで init() をもう一度呼んでも、タブのボタンのハンドラは重ならない', async () => {
		await mount({ draft: true });
		const BgE = await import('@bge/admin/BgE.js');
		BgE.init();
		const changes: string[] = [];
		BgE.registerHooks({ onContentAreaChange: (mode) => changes.push(mode) });
		try {
			root.querySelector<HTMLElement>('#CbeSoukouBtn')?.click();
			root.querySelector<HTMLElement>('#CbeHonkouBtn')?.click();
			expect(changes).toEqual(['draft', 'publish']);
		} finally {
			BgE.registerHooks({});
		}
	});

	test('下書きありの後に下書きなしでマウントし直すと、現在の編集領域は新しい本稿になる', async () => {
		await mount({ draft: true });
		unmountAdmin();
		root.remove();
		await mount();
		const BgE = await import('@bge/admin/BgE.js');
		expect(BgE.currentContentArea.getNode()).toBe(root.querySelector('#ValueArea'));
	});

	test('CSS の <link> は、iframe の head に移る。親では bge_style*.css だけ無効になる', async () => {
		await mount();
		const frameHrefs = [...(frameDocument()?.querySelectorAll('head link') ?? [])].map(
			(link) => link.getAttribute('href'),
		);
		expect(frameHrefs).toEqual(
			expect.arrayContaining([
				'/css/admin/burger_editor.css',
				'/css/bge_style_default.css',
				'/css/bge_style.css',
			]),
		);
		const parentLinks = [
			...document.head.querySelectorAll('link[data-bge-storybook]'),
		].map((link) => [link.getAttribute('href'), link.getAttribute('rel')]);
		expect(parentLinks).toEqual([
			['/css/admin/burger_editor.css', 'stylesheet'],
			['/css/bge_style_default.css', 'nofollow'],
			['/css/bge_style.css', 'nofollow'],
		]);
	});

	test('片付けると、置いた <link> も消える', async () => {
		await mount();
		unmountAdmin();
		expect(document.head.querySelectorAll('link[data-bge-storybook]')).toHaveLength(0);
	});

	test('何もマウントしていないときの片付けは何もしない', () => {
		unmountAdmin();
		root = document.createElement('div');
		expect(() => unmountAdmin()).not.toThrow();
	});

	test('片付けは何度呼んでも同じ（2 回目は何も壊さない）', async () => {
		root = document.createElement('div');
		document.body.append(root);
		const dispose = await mountAdmin(root, fixtures, { ...base });
		dispose();
		root.innerHTML = '<p id="kept">次の内容</p>';
		dispose();
		expect(root.querySelector('#kept')).not.toBeNull();
	});

	test('前回の編集の退避（sessionStorage の bge-*）が残っていても、確認を出さずに片付ける', async () => {
		const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
		sessionStorage.setItem('bge-main-content_BgeMainField', '<div data-bgb="hr"></div>');
		sessionStorage.setItem('unrelated', 'keep');

		await mount({ content: fixtures.blocks.title });

		expect(confirm).not.toHaveBeenCalled();
		expect(sessionStorage.getItem('unrelated')).toBe('keep');
		expect(
			Object.keys(sessionStorage).filter((key) => key.startsWith('bge-')),
		).not.toContain('bge-main-content_BgeMainField');
		confirm.mockRestore();
	});

	test('続けてマウントしても、前の内容は残らない', async () => {
		await mount({ content: fixtures.blocks.hr });
		await mountAdmin(root, fixtures, { content: fixtures.blocks.title, ...base });
		await vi.waitFor(() => {
			expect(frameDocument()?.querySelectorAll('#bge-content [data-bgb]')).toHaveLength(
				1,
			);
		});
		expect(
			frameDocument()?.querySelector('#bge-content [data-bgb="title"]'),
		).not.toBeNull();
	});

	describe('waitForStylesheets', () => {
		/**
		 *
		 */
		function pendingLinks() {
			return [...document.head.querySelectorAll('link[data-bge-storybook]')];
		}

		test('<link> の読み込み（失敗も含む）が終わるまで初期化を待つ', async () => {
			root = document.createElement('div');
			document.body.append(root);
			const mounting = mountAdmin(root, fixtures, { ...base, waitForStylesheets: true });
			await new Promise((resolve) => setTimeout(resolve, 20));
			expect(root.querySelector('#ValueArea')).toBeNull();

			const [first, second, third] = pendingLinks();
			first?.dispatchEvent(new Event('load'));
			second?.dispatchEvent(new Event('load'));
			await new Promise((resolve) => setTimeout(resolve, 20));
			expect(root.querySelector('#ValueArea')).toBeNull();

			third?.dispatchEvent(new Event('error'));
			await mounting;
			expect(root.querySelector('#ValueArea iframe')).not.toBeNull();
		});

		test('どれも読み込みが終わらなくても、上限で初期化に進む', async () => {
			vi.useFakeTimers();
			try {
				root = document.createElement('div');
				document.body.append(root);
				const mounting = mountAdmin(root, fixtures, {
					...base,
					waitForStylesheets: true,
				});
				await vi.advanceTimersByTimeAsync(9000);
				expect(root.querySelector('#ValueArea')).toBeNull();
				await vi.advanceTimersByTimeAsync(2000);
				await mounting;
				expect(root.querySelector('#ValueArea iframe')).not.toBeNull();
			} finally {
				vi.useRealTimers();
			}
		});

		test('待っている間に別のマウントが入ると、古いほうは初期化せず、新しいほうの内容を壊さない', async () => {
			root = document.createElement('div');
			document.body.append(root);
			const first = mountAdmin(root, fixtures, {
				content: fixtures.blocks.hr,
				...base,
				waitForStylesheets: true,
			});
			await new Promise((resolve) => setTimeout(resolve, 20));

			const second = mountAdmin(root, fixtures, {
				content: fixtures.blocks.title,
				...base,
				waitForStylesheets: true,
			});
			await new Promise((resolve) => setTimeout(resolve, 20));
			for (const link of pendingLinks()) {
				link.dispatchEvent(new Event('load'));
			}
			const [disposeFirst] = await Promise.all([first, second]);

			await vi.waitFor(() => {
				expect(frameDocument()?.querySelectorAll('#bge-content [data-bgb]')).toHaveLength(
					1,
				);
			});
			expect(
				frameDocument()?.querySelector('#bge-content [data-bgb="title"]'),
			).not.toBeNull();
			// 古いほうの片付けを呼んでも、新しいほうの内容は残る
			disposeFirst();
			expect(root.querySelector('#ValueArea iframe')).not.toBeNull();
		});
	});

	// client の README の「ホストへの組み込み」が書く契約。mountAdmin はホストとして init() を呼ぶ
	describe('ホストの hooks', () => {
		/**
		 * ファイルのアップロードと削除の部品を持つ、ファイルのダウンロードのタイプの編集ダイアログを開く。
		 * @returns 管理画面のモジュール
		 */
		async function openDownloadFileDialog() {
			await mount({ content: fixtures.blocks['download-file'], api: API_URLS });
			const BgE = await import('@bge/admin/BgE.js');
			frameDocument()!.querySelector<HTMLElement>('#bge-content [data-bgt]')!.click();
			expect(
				BgE.typeEditorDialog.el.querySelector('[data-bge-class="FileUploader"]'),
			).not.toBeNull();
			return BgE;
		}

		/**
		 * 編集ダイアログにファイルを 1 つドロップする。
		 * @param dialog 編集ダイアログの要素
		 */
		function dropFile(dialog: HTMLElement) {
			const event = new Event('drop', { bubbles: true, cancelable: true });
			Object.defineProperty(event, 'dataTransfer', {
				value: { files: [new File(['body'], 'sample.pdf', { type: 'application/pdf' })] },
			});
			dialog.dispatchEvent(event);
		}

		/**
		 * アップロードの本文にファイルが入るまで待ち、本文に入れた `_csrfToken` の値を返す。
		 * @param append `FormData.prototype.append` の spy
		 * @param append.mock spy の呼び出しの記録
		 * @param append.mock.calls 呼び出しごとの引数
		 * @returns 入れた `_csrfToken` の値（入れなければ空の配列）
		 */
		async function uploadedTokens(append: { mock: { calls: unknown[][] } }) {
			await vi.waitFor(() => {
				expect(append.mock.calls.some(([, value]) => value instanceof File)).toBe(true);
			});
			return append.mock.calls
				.filter(([name]) => name === '_csrfToken')
				.map(([, value]) => value);
		}

		/**
		 * ファイルを選んだことにして削除のボタンを押し、削除の要求の本文を返す。
		 * @param BgE 管理画面のモジュール
		 * @returns 削除の要求の本文
		 */
		async function deleteSelectedFile(BgE: typeof BgEModule) {
			const fetchSpy = vi.spyOn(window, 'fetch');
			const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
			try {
				BgE.componentObserver.notify('bge-file-select', {
					path: '/files/sample.pdf',
					isEmpty: false,
				});
				BgE.typeEditorDialog.el
					.querySelector<HTMLElement>('[data-bge-class="UploadFileDeleter"]')!
					.click();
				await vi.waitFor(() => {
					expect(fetchSpy.mock.calls.some(([url]) => url === API_URLS.fileDelete)).toBe(
						true,
					);
				});
				const [, init] = fetchSpy.mock.calls.find(
					([url]) => url === API_URLS.fileDelete,
				)!;
				return init?.body as URLSearchParams;
			} finally {
				fetchSpy.mockRestore();
				confirm.mockRestore();
			}
		}

		test('README の順序（registerHooks → init → save）で、保存と、プレビューの内容の取り出しができる', async () => {
			const BgE = await import('@bge/admin/BgE.js');
			const changes: string[] = [];
			BgE.registerHooks({
				getCsrfToken: () => Promise.resolve('token'),
				onContentAreaChange: (mode) => changes.push(mode),
			});
			await mount({ content: fixtures.blocks.hr });
			// 出力したときの内容が残っていると save() の結果と区別できないので、空にしてから保存する
			const mainField = root.querySelector<HTMLInputElement>('#BgeMainField')!;
			mainField.value = '';
			BgE.save();
			expect(mainField.value).toContain('data-bgb="hr"');
			expect(BgE.getCurrentContent()).toContain('data-bgb="hr"');
			expect(changes).toEqual(['publish']);
		});

		test('下書きのある画面でも、初期化のときに publish を受け取る', async () => {
			const BgE = await import('@bge/admin/BgE.js');
			const changes: string[] = [];
			BgE.registerHooks({ onContentAreaChange: (mode) => changes.push(mode) });
			await mount({ draft: true });
			expect(changes).toEqual(['publish']);
		});

		test('下書きの無い画面では、publish だけを受け取る', async () => {
			const BgE = await import('@bge/admin/BgE.js');
			const changes: string[] = [];
			BgE.registerHooks({ onContentAreaChange: (mode) => changes.push(mode) });
			await mount();
			expect(root.querySelector('#CbeSoukouBtn')).toBeNull();
			expect(changes).toEqual(['publish']);
		});

		test('registerHooks をもう一度呼ぶと、前の hooks は呼ばれない（マージしない）', async () => {
			await mount({ content: fixtures.blocks.hr, draft: fixtures.blocks.title });
			const BgE = await import('@bge/admin/BgE.js');
			const first: string[] = [];
			const second: string[] = [];
			BgE.registerHooks({ onContentAreaChange: (mode) => first.push(mode) });
			BgE.registerHooks({ getCsrfToken: () => Promise.resolve('token') });
			root.querySelector<HTMLElement>('#CbeSoukouBtn')!.click();
			expect(BgE.getCurrentContent()).toContain('data-bgb="title"');
			await expect(BgE.getCsrfToken('upload')).resolves.toBe('token');
			BgE.registerHooks({ onContentAreaChange: (mode) => second.push(mode) });
			root.querySelector<HTMLElement>('#CbeHonkouBtn')!.click();
			expect(BgE.getCurrentContent()).toContain('data-bgb="hr"');
			expect(first).toEqual([]);
			expect(second).toEqual(['publish']);
			await expect(BgE.getCsrfToken('upload')).resolves.toBeUndefined();
		});

		test('getCurrentContent は、下書きのタブでは下書きを、本稿のタブに戻すと本稿を返す', async () => {
			await mount({ content: fixtures.blocks.hr, draft: fixtures.blocks.title });
			const BgE = await import('@bge/admin/BgE.js');
			root.querySelector<HTMLElement>('#CbeSoukouBtn')!.click();
			await vi.waitFor(() => {
				expect(BgE.getCurrentContent()).toContain('data-bgb="title"');
			});
			expect(BgE.getCurrentContent()).not.toContain('data-bgb="hr"');
			root.querySelector<HTMLElement>('#CbeHonkouBtn')!.click();
			expect(BgE.getCurrentContent()).toContain('data-bgb="hr"');
			expect(BgE.getCurrentContent()).not.toContain('data-bgb="title"');
		});

		test.each([
			['文字列を返すと、本文に _csrfToken を付ける', 'token-value', ['token-value']],
			['undefined を返すと、本文に _csrfToken を付けない', undefined, []],
			['空文字を返すと、本文に _csrfToken を付けない', '', []],
		])('アップロード: getCsrfToken が%s', async (_label, token, expected) => {
			const BgE = await openDownloadFileDialog();
			const operations: string[] = [];
			BgE.registerHooks({
				getCsrfToken: (operation) => {
					operations.push(operation);
					return Promise.resolve(token);
				},
			});
			const append = vi.spyOn(FormData.prototype, 'append');
			try {
				dropFile(BgE.typeEditorDialog.el);
				expect(await uploadedTokens(append)).toEqual(expected);
				expect(operations).toEqual(['upload']);
			} finally {
				append.mockRestore();
			}
		});

		test('アップロード: getCsrfToken を渡さないと、本文に _csrfToken を付けない', async () => {
			const BgE = await openDownloadFileDialog();
			BgE.registerHooks({});
			const append = vi.spyOn(FormData.prototype, 'append');
			try {
				dropFile(BgE.typeEditorDialog.el);
				expect(await uploadedTokens(append)).toEqual([]);
			} finally {
				append.mockRestore();
			}
		});

		test.each([
			['reject する', () => Promise.reject(new Error('no token'))],
			[
				'例外を投げる',
				() => {
					throw new Error('no token');
				},
			],
		])(
			'アップロード: getCsrfToken が%sと、送らずに bge-file-upload-error を通知する',
			async (_label, getCsrfToken) => {
				const BgE = await openDownloadFileDialog();
				BgE.registerHooks({ getCsrfToken });
				const errors: string[] = [];
				BgE.componentObserver.on(
					'bge-file-upload-error',
					(message) => errors.push(message),
					// tsc は EditorComponent を求める。ESLint の型情報は @bge/admin を解決できず、不要と誤って判定する
					// eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion
					{} as never,
				);
				const append = vi.spyOn(FormData.prototype, 'append');
				try {
					dropFile(BgE.typeEditorDialog.el);
					await vi.waitFor(() => {
						expect(errors).toEqual(['CSRF token error']);
					});
					expect(append).not.toHaveBeenCalled();
				} finally {
					append.mockRestore();
				}
			},
		);

		test.each([
			['文字列を返すと、本文の _csrfToken はその文字列', 'token-value', 'token-value'],
			['undefined を返すと、本文の _csrfToken は空文字', undefined, ''],
		])('削除: getCsrfToken が%s', async (_label, token, expected) => {
			const BgE = await openDownloadFileDialog();
			const operations: string[] = [];
			BgE.registerHooks({
				getCsrfToken: (operation) => {
					operations.push(operation);
					return Promise.resolve(token);
				},
			});
			const body = await deleteSelectedFile(BgE);
			expect(body.get('_csrfToken')).toBe(expected);
			expect(body.get('file')).toBe('/files/sample.pdf');
			expect(operations).toEqual(['delete']);
		});

		test('削除: getCsrfToken を渡さないと、本文の _csrfToken は空文字', async () => {
			const BgE = await openDownloadFileDialog();
			BgE.registerHooks({});
			const body = await deleteSelectedFile(BgE);
			expect(body.get('_csrfToken')).toBe('');
		});

		test('削除: サーバーが 1 を返さないと、bge-file-delete-error で理由を通知する', async () => {
			const BgE = await openDownloadFileDialog();
			const errors: string[] = [];
			BgE.componentObserver.on(
				'bge-file-delete-error',
				(message) => errors.push(message),
				// tsc は EditorComponent を求める。ESLint の型情報は @bge/admin を解決できず、不要と誤って判定する
				// eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion
				{} as never,
			);
			const fetchSpy = vi.spyOn(window, 'fetch').mockResolvedValue(new Response('0'));
			const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
			try {
				BgE.componentObserver.notify('bge-file-select', {
					path: '/files/sample.pdf',
					isEmpty: false,
				});
				BgE.typeEditorDialog.el
					.querySelector<HTMLElement>('[data-bge-class="UploadFileDeleter"]')!
					.click();
				await vi.waitFor(() => {
					expect(errors).toEqual(['Server Error']);
				});
			} finally {
				fetchSpy.mockRestore();
				confirm.mockRestore();
			}
		});

		test('削除: getCsrfToken が reject すると、送らずに bge-file-delete-error を通知する', async () => {
			const BgE = await openDownloadFileDialog();
			BgE.registerHooks({ getCsrfToken: () => Promise.reject(new Error('no token')) });
			const errors: string[] = [];
			BgE.componentObserver.on(
				'bge-file-delete-error',
				(message) => errors.push(message),
				// tsc は EditorComponent を求める。ESLint の型情報は @bge/admin を解決できず、不要と誤って判定する
				// eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion
				{} as never,
			);
			const fetchSpy = vi.spyOn(window, 'fetch');
			const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
			try {
				BgE.componentObserver.notify('bge-file-select', {
					path: '/files/sample.pdf',
					isEmpty: false,
				});
				BgE.typeEditorDialog.el
					.querySelector<HTMLElement>('[data-bge-class="UploadFileDeleter"]')!
					.click();
				await vi.waitFor(() => {
					expect(errors).toEqual(['CSRF token error']);
				});
				expect(fetchSpy.mock.calls.some(([url]) => url === API_URLS.fileDelete)).toBe(
					false,
				);
			} finally {
				fetchSpy.mockRestore();
				confirm.mockRestore();
			}
		});
	});

	test('ファイルの一覧は、サーバーが返した名前や URL を HTML として解釈しない', async () => {
		const name = '<img src=x onerror="window.__bgeInjected = true">.pdf';
		const url = '/files/a" onmouseover="window.__bgeInjected = true.pdf';
		const filetime = '<b>2026/12/18</b>';
		const native = window.fetch.bind(window);
		const fetchSpy = vi.spyOn(window, 'fetch').mockImplementation((input, init) => {
			if (String(input).includes(API_URLS.fileList)) {
				return Promise.resolve(
					Response.json({
						data: [{ fileId: '<i>1</i>', fileid: '', name, url, filetime, size: 10 }],
						pagination: {
							pageMaxNumber: '2" data-injected="1',
							currentPageNumber: '1" data-injected="1',
							selectedFileId: '',
						},
					}),
				);
			}
			return native(input, init);
		});
		try {
			await mount({ content: fixtures.blocks['download-file'], api: API_URLS });
			frameDocument()!.querySelector<HTMLElement>('#bge-content [data-bgt]')!.click();
			const list = await import('@bge/admin/BgE.js').then((BgE) =>
				BgE.typeEditorDialog.el.querySelector<HTMLElement>(
					'[data-bge-class="UploadFileList"]',
				)!,
			);
			await vi.waitFor(() => {
				expect(list.querySelector('.bg-upload-filename')?.textContent).toBe(name);
			});
			expect(
				list.parentElement!.querySelector('img, b, i, [data-injected], [onmouseover]'),
			).toBeNull();
			expect(list.querySelector<HTMLElement>('.bg-upload-file')!.dataset.orgSrc).toBe(
				url,
			);
			expect(list.querySelector('.bg-upload-id')?.textContent).toBe('<i>1</i>');
			expect(list.querySelector('.file-info p:nth-child(3)')?.textContent).toContain(
				filetime,
			);
		} finally {
			fetchSpy.mockRestore();
		}
	});

	// client の README の「3.5 系からの移行」と BurgerTypeModule の JSDoc が書く、Addon の API
	describe('Addon の API', () => {
		/**
		 * タイプモジュールを、渡したオプションのものに差し替えて fn を実行し、元に戻す。
		 * タイプは作られるときにモジュールを結び付けるので、mount は fn の中で行う。
		 * @param name タイプモジュールの名前
		 * @param option `registerTypeModule()` に渡すオプション
		 * @param fn 差し替えている間に行うこと
		 */
		async function withModule(
			name: string,
			option: IBurgerTypeModuleConstructorOption,
			fn: (BgE: typeof BgEModule) => Promise<void>,
		) {
			const BgE = await import('@bge/admin/BgE.js');
			const { default: BurgerTypeModule } =
				await import('@bge/admin/BgE/BurgerTypeModule.js');
			const original = BgE.modules[name];
			BgE.modules[name] = new BurgerTypeModule(option);
			try {
				await fn(BgE);
			} finally {
				if (original) {
					BgE.modules[name] = original;
				} else {
					delete BgE.modules[name];
				}
			}
		}

		test('data-bge-event: ":関数名" はクリックで呼び、コロンの無い "関数名" はその名前のイベントで呼ぶ', async () => {
			await mount({ content: fixtures.blocks.table });
			const BgE = await import('@bge/admin/BgE.js');
			// BgE と同じく、文書から #InputArea を探す
			const template = document.getElementById('InputArea')!.querySelector('.Typetable')!;
			template.insertAdjacentHTML(
				'beforeend',
				'<button type="button" data-bge-event=":probe"></button>' +
					'<button type="button" data-bge-event="probe"></button>',
			);
			const calls: [string, string | undefined, EventTarget | null][] = [];
			BgE.modules.Table!.customFunctions.probe = function (e) {
				calls.push([e.type, (this as HTMLElement).dataset.bgeEvent, e.currentTarget]);
			};
			try {
				frameDocument()!
					.querySelector<HTMLElement>('#bge-content [data-bgt="table"]')!
					.click();
				const { el } = BgE.typeEditorDialog;
				const byEvent = (value: string) =>
					el.querySelector<HTMLElement>(`[data-bge-event="${value}"]`)!;
				byEvent(':probe').click();
				byEvent('probe').click();
				byEvent('probe').dispatchEvent(new Event('probe', { bubbles: true }));
				expect(calls).toEqual([
					['click', ':probe', el],
					['probe', 'probe', el],
				]);
			} finally {
				delete BgE.modules.Table!.customFunctions.probe;
			}
		});

		test('カスタム関数が false を返すと、外側の data-bge-event の関数は呼ばれない', async () => {
			await mount({ content: fixtures.blocks.table });
			const BgE = await import('@bge/admin/BgE.js');
			const template = document.getElementById('InputArea')!.querySelector('.Typetable')!;
			template.insertAdjacentHTML(
				'beforeend',
				'<div data-bge-event=":outer">' +
					'<button type="button" data-bge-event=":stop"></button>' +
					'<button type="button" data-bge-event=":pass"></button>' +
					'</div>',
			);
			const calls: string[] = [];
			const functions = BgE.modules.Table!.customFunctions;
			functions.outer = function () {
				calls.push(`outer:${(this as HTMLElement).dataset.bgeEvent}`);
			};
			functions.stop = () => {
				calls.push('stop');
				return false;
			};
			functions.pass = () => {
				calls.push('pass');
			};
			try {
				frameDocument()!
					.querySelector<HTMLElement>('#bge-content [data-bgt="table"]')!
					.click();
				const { el } = BgE.typeEditorDialog;
				const stop = new MouseEvent('click', { bubbles: true, cancelable: true });
				el.querySelector('[data-bge-event=":stop"]')!.dispatchEvent(stop);
				el.querySelector<HTMLElement>('[data-bge-event=":pass"]')!.click();
				expect(calls).toEqual(['stop', 'pass', 'outer::outer']);
				expect(stop.defaultPrevented).toBe(true);
			} finally {
				delete functions.outer;
				delete functions.stop;
				delete functions.pass;
			}
		});

		test('fire は、this をタイプモジュールにし、関数名の cancelable な Event と引数を渡す', async () => {
			await mount();
			const BgE = await import('@bge/admin/BgE.js');
			const module = BgE.modules.Table!;
			const received: unknown[] = [];
			module.customFunctions.probe = function (e, ...args) {
				received.push(this, e.type, e.cancelable, ...args);
				return 'result';
			};
			try {
				const dialog = BgE.typeEditorDialog;
				const type = {} as never;
				expect(module.fire('probe', dialog, type, module, 'extra')).toBe('result');
				expect(received).toEqual([module, 'probe', true, dialog, type, module, 'extra']);
				expect(module.fire('missing', dialog, type, module)).toBeUndefined();
			} finally {
				delete module.customFunctions.probe;
			}
		});

		test('beforeOpen の data を書き換えると、編集フォームに入る値が変わる', async () => {
			await withModule(
				'TitleH2',
				{
					beforeOpen(_editorDialog, _type, data) {
						data!['title-h2'] = 'beforeOpen で書き換えた見出し';
					},
				},
				async (BgE) => {
					await mount({ content: fixtures.blocks.title });
					frameDocument()!.querySelector<HTMLElement>('#bge-content [data-bgt]')!.click();
					expect(
						BgE.typeEditorDialog.el.querySelector<HTMLInputElement>(
							'[name="bge-title-h2"]',
						)!.value,
					).toBe('beforeOpen で書き換えた見出し');
				},
			);
		});

		test('isDisable が空でない文字列を返すと、ブロックの一覧から追加できず、alert で理由を出す', async () => {
			await withModule('TitleH2', { isDisable: () => '見出しは使えません' }, async () => {
				await mount();
				const alert = vi.spyOn(window, 'alert').mockImplementation(() => {});
				try {
					const before = frameDocument()!.querySelectorAll(
						'#bge-content [data-bgb]',
					).length;
					document
						.querySelector<HTMLElement>('#PanelArea li[data-bge-block="title"]')!
						.click();
					expect(alert).toHaveBeenCalledWith('見出しは使えません');
					expect(
						frameDocument()!.querySelectorAll('#bge-content [data-bgb]'),
					).toHaveLength(before);
				} finally {
					alert.mockRestore();
				}
			});
		});

		test('アップデートすると、migrate が返したデータが新しいテンプレートに入り、migrateElement が呼ばれる', async () => {
			const migrated: unknown[] = [];
			await withModule(
				'TitleH2',
				{
					migrate: () => ({ 'title-h2': 'migrate で移した見出し' }),
					migrateElement(data, type) {
						migrated.push(data['title-h2'], type.el.dataset.bgtVer);
					},
				},
				async () => {
					await mount({
						content: fixtures.blocks.title!.replace(
							'data-bgt-ver="2.1.0"',
							'data-bgt-ver="0.0.1"',
						),
					});
					document.querySelector<HTMLElement>('#ValueMigrationMessage button')!.click();
					await vi.waitFor(() => {
						expect(migrated).toEqual(['migrate で移した見出し', '2.1.0']);
					});
					expect(
						frameDocument()!.querySelector('[data-bge="title-h2"]')?.textContent,
					).toBe('migrate で移した見出し');
				},
			);
		});
	});

	describe('タイプ編集ダイアログ', () => {
		// タイプごとに、そのタイプを持つブロックを 1 つ選ぶ
		const blockByType = new Map<string, string>();
		for (const [name, html] of Object.entries(fixtures.blocks)) {
			const type = /data-bgt="([\w-]+)"/.exec(html)?.[1];
			if (type && !blockByType.has(type)) {
				blockByType.set(type, name);
			}
		}

		test('すべてのタイプが、ブロックのどれかに入っている', () => {
			expect([...blockByType.keys()].toSorted()).toEqual(
				Object.keys(fixtures.types).toSorted(),
			);
		});

		test.each([...blockByType])(
			'%s: タイプをクリックすると、編集ダイアログが開く（%s）',
			async (_type, blockName) => {
				await mount({ content: fixtures.blocks[blockName], draft: true, api: API_URLS });
				const doc = frameDocument()!;
				const target = doc.querySelector<HTMLElement>('#bge-content [data-bgt]')!;
				target.dispatchEvent(
					new (doc.defaultView as Window & typeof globalThis).MouseEvent('click', {
						bubbles: true,
					}),
				);

				await vi.waitFor(() => {
					const dialog = document.querySelector<HTMLElement>(
						'dialog[open]:has(#ContentsEditArea)',
					);
					expect(dialog).not.toBeNull();
					expect(dialog?.style.display).not.toBe('none');
				});
			},
		);
	});
});
