import type { ListResponse } from './fake-backend.js';

import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest';

import { API_URLS, TOKEN_URL, createFakeBackend } from './fake-backend.js';
import { installGlobals } from './globals.js';
import { installBackend } from './install-backend.js';

const backend = () =>
	createFakeBackend({
		images: [
			{ name: 'a.png', url: '/a.png', size: 1 },
			{ name: 'b.png', url: '/b.png', size: 2 },
		],
		files: [],
		createUrl: (file) => `blob:${file.name}`,
	});

let uninstall: (() => void) | undefined;

beforeAll(() => {
	installGlobals();
});

afterEach(() => {
	uninstall?.();
	uninstall = undefined;
});

/**
 *
 * @param method
 * @param url
 * @param body
 */
function sendXhr(method: string, url: string, body?: FormData) {
	return new Promise<{ status: number; text: string }>((resolve) => {
		const xhr = new XMLHttpRequest();
		xhr.addEventListener('load', () => {
			resolve({ status: xhr.status, text: xhr.responseText });
		});
		xhr.open(method, url);
		xhr.send(body ?? null);
	});
}

describe('$.ajax', () => {
	test('バックエンドの URL には、バックエンドの応答が返る', async () => {
		uninstall = installBackend(backend());
		const result = await $.ajax({ url: API_URLS.imgList, dataType: 'json' });
		expect((result as ListResponse).data.map((file) => file.name)).toEqual([
			'画像無し',
			'b.png',
			'a.png',
		]);
	});

	test('削除は、本文の file で選んだファイルを消す', async () => {
		const fake = backend();
		uninstall = installBackend(fake);
		await expect(
			$.ajax({ url: API_URLS.imgDelete, type: 'POST', data: { file: '/a.png' } }),
		).resolves.toBe('1');
		const result = await $.ajax({ url: API_URLS.imgList, dataType: 'json' });
		expect((result as ListResponse).data.map((file) => file.fileId)).toEqual(['', '2']);
	});

	test('片付けたあとは、バックエンドが答えない', async () => {
		const uninstallNow = installBackend(backend());
		await expect(
			$.ajax({ url: API_URLS.imgList, dataType: 'json' }),
		).resolves.toBeDefined();
		uninstallNow();
		const error = await $.ajax({ url: API_URLS.imgList, timeout: 200 }).then(
			() => {},
			// jqXHR は thenable なので、そのまま返すと再び待たれる。必要な値だけを取り出す
			(error_: JQuery.jqXHR) => ({
				status: error_.status,
				responseText: error_.responseText,
			}),
		);
		// 本物の通信に流れる（このテストの環境にはサーバーが無いので、200 にならない）
		expect(error?.status).not.toBe(200);
	});

	test('何度差し込んでも、最後のバックエンドだけが答える', async () => {
		installBackend(backend())();
		uninstall = installBackend(
			createFakeBackend({
				images: [{ name: 'only.png', url: '/only.png', size: 1 }],
				files: [],
			}),
		);
		const result = await $.ajax({ url: API_URLS.imgList, dataType: 'json' });
		expect((result as ListResponse).data.map((file) => file.name)).toEqual([
			'画像無し',
			'only.png',
		]);
	});

	test('バックエンドが失敗の応答を返せば、$.ajax も失敗する', async () => {
		uninstall = installBackend({
			handles: () => true,
			handle: () => ({ status: 500, body: 'broken' }),
		});
		const error = await $.ajax({ url: '/anything' }).then(
			() => {},
			// jqXHR は thenable なので、そのまま返すと再び待たれる。必要な値だけを取り出す
			(error_: JQuery.jqXHR) => ({
				status: error_.status,
				responseText: error_.responseText,
			}),
		);
		expect(error?.status).toBe(500);
		expect(error?.responseText).toBe('broken');
	});

	test('file の無い削除は、何も消さずに 0 を返す', async () => {
		uninstall = installBackend(backend());
		await expect(
			$.ajax({ url: API_URLS.imgDelete, type: 'POST', data: {} }),
		).resolves.toBe('0');
	});
});

describe('XMLHttpRequest', () => {
	test('トークンの取得に答える', async () => {
		uninstall = installBackend(backend());
		const result = await sendXhr('GET', TOKEN_URL);
		expect(result).toEqual({ status: 200, text: 'fake-csrf-token' });
	});

	test('アップロードしたファイルが、一覧の先頭に入る', async () => {
		uninstall = installBackend(backend());
		const form = new FormData();
		form.append('file', new File(['x'], 'new.png', { type: 'image/png' }));
		const uploaded = await sendXhr('POST', API_URLS.imgUpload, form);
		expect(uploaded.status).toBe(200);

		const list = await $.ajax({ url: API_URLS.imgList, dataType: 'json' });
		expect((list as ListResponse).data[1]?.name).toBe('new.png');
	});

	test('バックエンドの URL でなければ、本物の XMLHttpRequest に流す（open より前に登録したリスナーも本物に付く）', () => {
		const open = vi.spyOn(XMLHttpRequest.prototype, 'open').mockImplementation(() => {});
		const add = vi.spyOn(XMLHttpRequest.prototype, 'addEventListener');
		try {
			uninstall = installBackend(backend());
			const xhr = new XMLHttpRequest();
			const listener = () => {};
			xhr.addEventListener('load', listener);
			xhr.open('GET', 'http://example.test/other');

			expect(open).toHaveBeenCalledWith('GET', 'http://example.test/other');
			expect(add).toHaveBeenCalledWith('load', listener);
		} finally {
			open.mockRestore();
			add.mockRestore();
		}
	});

	test('バックエンドの URL なら、本物の open は呼ばない', () => {
		const open = vi.spyOn(XMLHttpRequest.prototype, 'open');
		try {
			uninstall = installBackend(backend());
			new XMLHttpRequest().open('GET', TOKEN_URL);
			expect(open).not.toHaveBeenCalled();
		} finally {
			open.mockRestore();
		}
	});

	test('readyState などの定数を持つ', () => {
		uninstall = installBackend(backend());
		expect(XMLHttpRequest.DONE).toBe(4);
	});

	test('片付けると、XMLHttpRequest が元に戻る', () => {
		const native = window.XMLHttpRequest;
		installBackend(backend())();
		expect(window.XMLHttpRequest).toBe(native);
	});
});

describe('XMLHttpRequest（on* と response）', () => {
	test('onload と response、statusText も、偽の応答で使える', async () => {
		const uninstallNow = installBackend(createFakeBackend({ images: [], files: [] }));
		try {
			const xhr = new XMLHttpRequest();
			const loaded = new Promise<void>((resolve) => {
				xhr.addEventListener('load', () => resolve());
			});
			xhr.open('GET', TOKEN_URL);
			xhr.send();
			await loaded;
			expect(xhr.status).toBe(200);
			expect(xhr.statusText).toBe('OK');
			expect(xhr.response).toBe('fake-csrf-token');
		} finally {
			uninstallNow();
		}
	});
});
