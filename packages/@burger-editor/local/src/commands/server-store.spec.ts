import type * as fsWatcherModule from '../agent/fs-watcher.js';
import type * as appModule from '../app.js';

import fs from 'node:fs/promises';
import path from 'node:path';

import { afterEach, describe, expect, test, vi } from 'vitest';

import {
	makeLocalServerConfig,
	makeTmpRoots,
	type TmpRoots,
} from '../__tests__/fixtures.js';
import { createFsWatcher } from '../agent/fs-watcher.js';
import { createApp } from '../app.js';

import { bootLocalServer } from './server.js';

// The real ones, recorded: which store each is given shows nowhere else
vi.mock('../agent/fs-watcher.js', async (importOriginal) => {
	const original = await importOriginal<typeof fsWatcherModule>();
	return { ...original, createFsWatcher: vi.fn(original.createFsWatcher) };
});
vi.mock('../app.js', async (importOriginal) => {
	const original = await importOriginal<typeof appModule>();
	return { ...original, createApp: vi.fn(original.createApp) };
});

let tmp: TmpRoots | undefined;

afterEach(async () => {
	vi.clearAllMocks();
	await tmp?.[Symbol.asyncDispose]();
});

describe('bootLocalServer — the store of the app and the file watcher', () => {
	test('is one and the same, so that they share its lock', async () => {
		tmp = await makeTmpRoots('bge-boot-store-');

		await using _handle = await bootLocalServer(
			makeLocalServerConfig({ documentRoot: tmp.documentRoot }),
			tmp.path,
		);

		const appStore = vi.mocked(createApp).mock.calls[0]![0].store;
		expect(appStore).toBeDefined();
		expect(vi.mocked(createFsWatcher).mock.calls[0]![1].store).toBe(appStore);
	});

	test('holds the resolver state of a virtualTree site', async () => {
		tmp = await makeTmpRoots('bge-boot-store-', {
			pages: { '1.html': '---\npath: about.html\n---\n<p>old</p>\n' },
		});
		await using handle = await bootLocalServer(
			makeLocalServerConfig({
				documentRoot: tmp.documentRoot,
				host: '127.0.0.1',
				editableArea: null,
				virtualTree: { enabled: true, pathKey: 'path' },
				agent: { enabled: false },
			}),
			tmp.path,
		);

		const res = await fetch(new URL('/api/content', handle.url), {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ path: '/about.html', content: '<p>new</p>' }),
		});

		expect(res.status).toBe(200);
		await expect(
			fs.readFile(path.join(tmp.documentRoot, '1.html'), 'utf8'),
		).resolves.toContain('<p>new</p>');
	});
});
