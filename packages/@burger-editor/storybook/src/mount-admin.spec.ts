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

afterEach(() => {
	unmountAdmin();
	root.remove();
	sessionStorage.clear();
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
