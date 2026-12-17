import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { contentType, filesIn, staticFiles } from './static-files.js';

let dir: string;

beforeEach(async () => {
	dir = await fs.mkdtemp(path.join(os.tmpdir(), 'bge-static-'));
	await fs.writeFile(path.join(dir, 'a.css'), 'a{}');
	await fs.writeFile(path.join(dir, 'b.woff2'), 'font');
	await fs.writeFile(path.join(dir, 'c.txt'), 'text');
	await fs.mkdir(path.join(dir, 'sub'));
});

afterEach(async () => {
	await fs.rm(dir, { recursive: true, force: true });
});

describe('filesIn', () => {
	test('直下のファイルだけを、prefix つきの URL にする（ディレクトリは含めない）', () => {
		expect(
			filesIn(dir, 'x')
				.map(([url]) => url)
				.toSorted(),
		).toEqual(['x/a.css', 'x/b.woff2', 'x/c.txt']);
	});

	test('フィルターで絞れる', () => {
		expect(filesIn(dir, 'css', (name) => name.endsWith('.css'))).toEqual([
			['css/a.css', path.join(dir, 'a.css')],
		]);
	});

	test('ディレクトリが無ければ、ビルドを促す例外', () => {
		expect(() => filesIn(path.join(dir, 'missing'), 'x')).toThrow(/yarn build/);
	});
});

describe('contentType', () => {
	test.each([
		['a.css', 'text/css'],
		['a.WOFF2', 'font/woff2'],
		['a.woff', 'font/woff'],
		['a.svg', 'image/svg+xml'],
		['a.unknown', 'application/octet-stream'],
	])('%s', (file, expected) => {
		expect(contentType(file)).toBe(expected);
	});
});

describe('staticFiles', () => {
	type Middleware = (
		request: { url?: string },
		response: {
			setHeader: (name: string, value: string) => void;
			end: (body: Buffer) => void;
		},
		next: () => void,
	) => void;

	function middleware() {
		const plugin = staticFiles(new Map([['css/a.css', path.join(dir, 'a.css')]]));
		let handler: Middleware | undefined;
		(plugin.configureServer as (server: unknown) => void)({
			middlewares: {
				use(callback: Middleware) {
					handler = callback;
				},
			},
		});
		return { plugin, handler: handler! };
	}

	function request(url: string | undefined) {
		const { handler } = middleware();
		const response = { setHeader: vi.fn(), end: vi.fn() };
		const next = vi.fn();
		handler({ url }, response, next);
		return { response, next };
	}

	test('登録した URL には、ファイルの中身を Content-Type つきで返す（クエリは無視）', () => {
		const { response, next } = request('/css/a.css?v=1');
		expect(next).not.toHaveBeenCalled();
		expect(response.setHeader).toHaveBeenCalledWith('Content-Type', 'text/css');
		expect(response.end).toHaveBeenCalledWith(Buffer.from('a{}'));
	});

	test('ファイルが読めなければ（ビルド中に消えたなど）、例外にせず次へ流す', async () => {
		await fs.rm(path.join(dir, 'a.css'));
		const { response, next } = request('/css/a.css');
		expect(next).toHaveBeenCalledTimes(1);
		expect(response.end).not.toHaveBeenCalled();
	});

	test('登録の無い URL は、次へ流す', () => {
		const { response, next } = request('/other.css');
		expect(next).toHaveBeenCalledTimes(1);
		expect(response.end).not.toHaveBeenCalled();
	});

	test('不正なエスケープの URL は、例外にせず次へ流す', () => {
		const { next } = request('/css/%E0%A4%A');
		expect(next).toHaveBeenCalledTimes(1);
	});

	test('URL が無ければ次へ流す', () => {
		const { next } = request(undefined);
		expect(next).toHaveBeenCalledTimes(1);
	});

	test('storybook build では、登録したファイルをアセットとして出力する', () => {
		const { plugin } = middleware();
		const emitFile = vi.fn();
		(plugin.generateBundle as (this: unknown) => void).call({ emitFile });
		expect(emitFile).toHaveBeenCalledWith({
			type: 'asset',
			fileName: 'css/a.css',
			source: Buffer.from('a{}'),
		});
	});
});
