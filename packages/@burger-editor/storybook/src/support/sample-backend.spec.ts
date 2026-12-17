import type { ListResponse } from './fake-backend.js';

import { describe, expect, test } from 'vitest';

import { API_URLS } from './fake-backend.js';
import { createSampleBackend } from './sample-backend.js';

/**
 *
 * @param backend
 * @param url
 */
function list(backend: ReturnType<typeof createSampleBackend>, url: string) {
	const response = backend.handle({ method: 'GET', url });
	return JSON.parse(response!.body) as ListResponse;
}

describe('createSampleBackend', () => {
	test('画像は 1 ページ（10 件）を超える', () => {
		const result = list(createSampleBackend(), API_URLS.imgList);
		expect(result.pagination.pageMaxNumber).toBeGreaterThan(1);
	});

	test('画像の URL はすべて違う（削除や選択は URL で照合される）', () => {
		const backend = createSampleBackend();
		const urls = [1, 2, 3].flatMap((page) =>
			list(backend, `${API_URLS.imgList}?page=${page}`)
				.data.filter((file) => file.fileId !== '')
				.map((file) => file.url),
		);
		expect(new Set(urls).size).toBe(urls.length);
	});

	test('選んだ画像だけを削除する', () => {
		const backend = createSampleBackend();
		const target = [1, 2, 3]
			.flatMap((page) => list(backend, `${API_URLS.imgList}?page=${page}`).data)
			.find((file) => file.name === 'サンプル画像5.png')!;
		const response = backend.handle({
			method: 'POST',
			url: API_URLS.imgDelete,
			data: { file: target.url },
		});
		expect(response?.body).toBe('1');

		const names = [1, 2, 3].flatMap((page) =>
			list(backend, `${API_URLS.imgList}?page=${page}`).data.map((file) => file.name),
		);
		expect(names).not.toContain('サンプル画像5.png');
		expect(names).toContain('サンプル画像1.png');
	});
});
