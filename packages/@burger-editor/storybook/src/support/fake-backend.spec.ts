import type { ListResponse } from './fake-backend.js';

import { describe, expect, test } from 'vitest';

import { API_URLS, TOKEN_URL, createFakeBackend } from './fake-backend.js';

const now = () => new Date(2026, 0, 2, 3, 4);

/**
 *
 * @param imageCount
 * @param fileCount
 */
function createBackend(imageCount = 25, fileCount = 3) {
	return createFakeBackend({
		images: Array.from({ length: imageCount }, (_, i) => ({
			name: `img${i + 1}.png`,
			url: `/files/bgeditor/${i + 1}__img${i + 1}.png`,
			size: 100,
		})),
		files: Array.from({ length: fileCount }, (_, i) => ({
			name: `doc${i + 1}.pdf`,
			url: `/files/doc${i + 1}.pdf`,
			size: 200,
		})),
		createUrl: (file) => `blob:${file.name}`,
		now,
	});
}

/**
 *
 * @param backend
 * @param url
 */
function listOf(backend: ReturnType<typeof createBackend>, url: string): ListResponse {
	const response = backend.handle({ method: 'GET', url });
	expect(response?.status).toBe(200);
	return JSON.parse(response!.body) as ListResponse;
}

describe('一覧', () => {
	test('画像は先頭が「画像無し」で、そのあとは fileId の降順', () => {
		const result = listOf(createBackend(), API_URLS.imgList);
		expect(result.data[0]).toMatchObject({ fileId: '', name: '画像無し', size: 0 });
		expect(result.data.slice(1, 4).map((file) => file.fileId)).toEqual([
			'25',
			'24',
			'23',
		]);
	});

	test('ファイルには「画像無し」が付かない', () => {
		const result = listOf(createBackend(), API_URLS.fileList);
		expect(result.data.map((file) => file.name)).toEqual([
			'doc3.pdf',
			'doc2.pdf',
			'doc1.pdf',
		]);
	});

	test('1 ページ 10 件で、最大ページ数を返す', () => {
		const result = listOf(createBackend(), `${API_URLS.imgList}?page=1`);
		expect(result.data).toHaveLength(10);
		// 25 件 + 画像無し = 26 件 → 3 ページ
		expect(result.pagination).toMatchObject({ pageMaxNumber: 3, currentPageNumber: 1 });
	});

	test('指定ページを返す。範囲外なら先頭ページ', () => {
		const backend = createBackend();
		expect(listOf(backend, `${API_URLS.imgList}?page=3`).data).toHaveLength(6);
		expect(
			listOf(backend, `${API_URLS.imgList}?page=9`).pagination.currentPageNumber,
		).toBe(1);
	});

	test('選択済みの画像があれば、初期表示（page なし）はそのページ', () => {
		// fileId 3 は、降順で 画像無し + 25..4 の後ろ → index 23 → 3 ページ目
		const result = listOf(
			createBackend(),
			`${API_URLS.imgList}?selected=${encodeURIComponent('/files/bgeditor/3__img3.png')}`,
		);
		expect(result.pagination).toMatchObject({
			currentPageNumber: 3,
			selectedFileId: '3',
		});
	});

	test('検索は fileId と名前の部分一致', () => {
		const backend = createBackend();
		const result = listOf(backend, `${API_URLS.imgList}?word=img2&page=1`);
		// img2, img20..img25
		expect(
			result.data.filter((file) => file.fileId !== '').map((file) => file.name),
		).toEqual([
			'img25.png',
			'img24.png',
			'img23.png',
			'img22.png',
			'img21.png',
			'img20.png',
			'img2.png',
		]);
	});
});

describe('一覧の端の場合', () => {
	test('ファイルが 0 件でも、最大ページ数は 1（PHP の intdiv(count - 1, 10) + 1）', () => {
		const result = listOf(createBackend(0, 0), API_URLS.fileList);
		expect(result.data).toEqual([]);
		expect(result.pagination).toMatchObject({ pageMaxNumber: 1, currentPageNumber: 1 });
	});

	test('ちょうど 10 件なら 1 ページ、11 件なら 2 ページ', () => {
		expect(listOf(createBackend(0, 10), API_URLS.fileList).pagination.pageMaxNumber).toBe(
			1,
		);
		expect(listOf(createBackend(0, 11), API_URLS.fileList).pagination.pageMaxNumber).toBe(
			2,
		);
	});

	test('検索に合わない選択済みの画像は、選択済みにならない', () => {
		const result = listOf(
			createBackend(),
			`${API_URLS.imgList}?word=img2&selected=${encodeURIComponent('/files/bgeditor/3__img3.png')}`,
		);
		expect(result.pagination.selectedFileId).toBeNull();
	});

	test('検索に合う選択済みの画像は、選択済みになる', () => {
		const result = listOf(
			createBackend(),
			`${API_URLS.imgList}?word=img2&selected=${encodeURIComponent('/files/bgeditor/22__img22.png')}`,
		);
		expect(result.pagination.selectedFileId).toBe('22');
	});
});

describe('アップロードと削除', () => {
	test('画像をアップロードすると、先頭（画像無しの次）に入り、選択済みになる', () => {
		const backend = createBackend(2);
		const response = backend.handle({
			method: 'POST',
			url: API_URLS.imgUpload,
			file: new File(['x'], 'new.png', { type: 'image/png' }),
		});
		const result = JSON.parse(response!.body) as ListResponse;
		expect(result.error).toBe(false);
		expect(result.data[1]).toMatchObject({
			name: 'new.png',
			url: 'blob:new.png',
			fileId: '3',
			filetime: '2026/01/02 03:04',
		});
		expect(result.pagination.selectedFileId).toBe('3');
	});

	test('ファイルをアップロードすると、ファイルの一覧に入る（画像の一覧には入らない）', () => {
		const backend = createBackend(1, 1);
		const response = backend.handle({
			method: 'POST',
			url: API_URLS.fileUpload,
			file: new File(['x'], 'new.pdf', { type: 'application/pdf' }),
		});
		const result = JSON.parse(response!.body) as ListResponse;
		expect(result.data.map((file) => file.name)).toEqual(['new.pdf', 'doc1.pdf']);
		expect(listOf(backend, API_URLS.imgList).data.map((file) => file.name)).not.toContain(
			'new.pdf',
		);
	});

	test('ファイルの削除は、ファイルの一覧から消す', () => {
		const backend = createBackend(1, 2);
		expect(
			backend.handle({
				method: 'POST',
				url: API_URLS.fileDelete,
				data: { file: '/files/doc1.pdf' },
			})?.body,
		).toBe('1');
		expect(listOf(backend, API_URLS.fileList).data.map((file) => file.name)).toEqual([
			'doc2.pdf',
		]);
	});

	test('削除する file が無ければ "0"', () => {
		const backend = createBackend(2);
		expect(backend.handle({ method: 'POST', url: API_URLS.imgDelete })?.body).toBe('0');
		expect(
			backend.handle({ method: 'POST', url: API_URLS.imgDelete, data: { file: '' } })
				?.body,
		).toBe('0');
	});

	test('ファイルがなければエラー', () => {
		const response = createBackend().handle({ method: 'POST', url: API_URLS.fileUpload });
		expect(JSON.parse(response!.body)).toMatchObject({ error: true });
	});

	test('削除は成功で "1"、存在しなければ "0"。削除後の一覧から消える', () => {
		const backend = createBackend(2);
		const path = '/files/bgeditor/1__img1.png';
		expect(
			backend.handle({ method: 'POST', url: API_URLS.imgDelete, data: { file: path } })
				?.body,
		).toBe('1');
		expect(
			backend.handle({ method: 'POST', url: API_URLS.imgDelete, data: { file: path } })
				?.body,
		).toBe('0');
		expect(listOf(backend, API_URLS.imgList).data.map((file) => file.name)).toEqual([
			'画像無し',
			'img2.png',
		]);
	});
});

describe('対象外の要求', () => {
	test('CSRF トークンを返す', () => {
		expect(backendResponse(`${TOKEN_URL}?requestview=false`)?.status).toBe(200);
	});

	test('handles は、このバックエンドの URL だけ true', () => {
		const backend = createBackend();
		expect(backend.handles(`${TOKEN_URL}?requestview=false`)).toBe(true);
		expect(backend.handles(`${API_URLS.imgList}?page=1`)).toBe(true);
		expect(backend.handles('/other/api')).toBe(false);
		expect(backend.handles(`https://example.com${API_URLS.imgList}`)).toBe(false);
	});

	test('URL として読めないものは、例外にせず対象外', () => {
		const backend = createBackend();
		expect(backend.handles('http://')).toBe(false);
		expect(backend.handle({ method: 'GET', url: 'http://' })).toBeUndefined();
	});

	test('このバックエンドの URL でなければ undefined', () => {
		expect(backendResponse('/other/api')).toBeUndefined();
		expect(backendResponse('https://example.com/__bge-fake/img_list')).toBeUndefined();
	});
});

/**
 *
 * @param url
 */
function backendResponse(url: string) {
	return createBackend().handle({ method: 'GET', url });
}
