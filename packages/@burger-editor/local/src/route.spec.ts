import fs from 'node:fs/promises';
import path from 'node:path';

import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import {
	createTestApp,
	externalSaveAfterWrite,
	makeLocalServerConfig,
	makeTmpRoots,
	type TestApp,
	type TmpRoots,
} from './__tests__/fixtures.js';
import { createApp } from './app.js';
import { createResolverStateStore } from './resolver-state-store.js';

/**
 * Spin up a fresh tmp documentRoot + assetsRoot pair. Each test gets its own
 * tree so that file writes don't leak between cases. The returned `tmp`
 * handle must be disposed (`await tmp[Symbol.asyncDispose]()`) in the
 * caller's `afterEach`.
 */
async function makeTmpDocumentRoot(): Promise<{
	documentRoot: string;
	assetsRoot: string;
	tmp: TmpRoots;
}> {
	const tmp = await makeTmpRoots('bge-route-');
	return { documentRoot: tmp.documentRoot, assetsRoot: tmp.assetsRoot, tmp };
}

type ConfigOverrides = {
	virtualTreeEnabled: boolean;
	pathKey?: string;
	editableArea?: string | null;
};

/**
 * Mirrors production boot (`loadResolverStateOrExit` → strict mode): the
 * local server boots in strict mode, so tests must too — otherwise a
 * regression that breaks the strict-throw path slips through under
 * `createTestApp`'s lenient-by-default counterpart. A documentRoot with
 * malformed Front Matter makes this REJECT (see the regression test below).
 * @param documentRoot
 * @param assetsRoot
 * @param overrides
 */
async function buildApp(
	documentRoot: string,
	assetsRoot: string,
	overrides: ConfigOverrides,
): Promise<Pick<TestApp, 'request'>> {
	const { virtualTreeEnabled, pathKey = 'path', editableArea = null } = overrides;
	const t = await createTestApp({
		config: makeLocalServerConfig({
			documentRoot,
			assetsRoot,
			editableArea,
			virtualTree: { enabled: virtualTreeEnabled, pathKey },
			agent: { enabled: false },
		}),
	});
	// `request` injects the `Host` header a real HTTP client always sends; the
	// app-wide `hostGuard` answers 403 to a request that has none.
	return { request: t.request };
}

describe('GET /api/tree', () => {
	let documentRoot: string;
	let assetsRoot: string;
	let tmp: ({ path: string } & AsyncDisposable) | undefined;

	beforeEach(async () => {
		({ documentRoot, assetsRoot, tmp } = await makeTmpDocumentRoot());
	});

	afterEach(async () => {
		await tmp?.[Symbol.asyncDispose]();
	});

	test('buildApp rejects on a documentRoot with malformed Front Matter (strict-mode contract)', async () => {
		// Regression guard: buildApp must mirror production
		// (loadResolverStateOrExit) and use strict mode. If anyone reverts the
		// `{ strict: true }` option in this file, the local server's boot-time
		// validation silently weakens. The fixture file has no Front Matter
		// at all, so a strict resolver throws naming it.
		await fs.writeFile(
			path.join(documentRoot, 'no-fm.html'),
			'<h1>no front matter</h1>',
			'utf8',
		);
		await expect(
			buildApp(documentRoot, assetsRoot, { virtualTreeEnabled: true }),
		).rejects.toThrow(/no-fm\.html/);
	});

	test('returns logical tree built from frontmatter when virtualTree is enabled', async () => {
		await fs.writeFile(
			path.join(documentRoot, '1.html'),
			'---\npath: about.html\n---\n<h1>About</h1>\n',
			'utf8',
		);
		await fs.writeFile(
			path.join(documentRoot, '2.html'),
			'---\npath: foo/bar.html\n---\n<h1>Bar</h1>\n',
			'utf8',
		);

		const app = await buildApp(documentRoot, assetsRoot, { virtualTreeEnabled: true });
		const res = await app.request('/api/tree');
		expect(res.status).toBe(200);
		const body = (await res.json()) as {
			tree: { name: string; path: string; id?: string; files?: unknown[] }[];
		};
		const names = body.tree.map((n) => n.name).toSorted();
		expect(names).toEqual(['about.html', 'foo']);
		// File leaves at the top level carry the disk id so the client can
		// render `name (id)` labels in virtualTree mode.
		const aboutLeaf = body.tree.find((n) => n.name === 'about.html');
		expect(aboutLeaf?.id).toBe('1.html');
	});

	test('virtual mode propagates id to nested leaves under DirInfo, not just the top level', async () => {
		await fs.writeFile(
			path.join(documentRoot, '7.html'),
			'---\npath: foo/bar/deep.html\n---\n<h1>Deep</h1>\n',
			'utf8',
		);
		const app = await buildApp(documentRoot, assetsRoot, { virtualTreeEnabled: true });
		const res = await app.request('/api/tree');
		const body = (await res.json()) as {
			tree: {
				name: string;
				path: string;
				id?: string;
				files?: { name: string; id?: string; files?: unknown[] }[];
			}[];
		};
		const fooDir = body.tree.find((n) => n.name === 'foo');
		expect(fooDir?.id).toBeUndefined(); // dirs themselves carry no id
		const barDir = fooDir?.files?.find((n) => n.name === 'bar') as
			{ name: string; id?: string; files?: { name: string; id?: string }[] } | undefined;
		const deepLeaf = barDir?.files?.find((n) => n.name === 'deep.html');
		expect(deepLeaf?.id).toBe('7.html');
	});

	test('directory mode tree leaves do not include an id field', async () => {
		await fs.writeFile(path.join(documentRoot, 'home.html'), '<h1>Home</h1>', 'utf8');
		const app = await buildApp(documentRoot, assetsRoot, { virtualTreeEnabled: false });
		const res = await app.request('/api/tree');
		const body = (await res.json()) as { tree: { name: string; id?: string }[] };
		expect(body.tree[0]?.name).toBe('home.html');
		expect(body.tree[0]?.id).toBeUndefined();
	});

	test('returns directory-based tree when virtualTree is disabled', async () => {
		await fs.mkdir(path.join(documentRoot, 'sub'));
		await fs.writeFile(
			path.join(documentRoot, 'sub', 'page.html'),
			'<h1>Page</h1>',
			'utf8',
		);

		const app = await buildApp(documentRoot, assetsRoot, { virtualTreeEnabled: false });
		const res = await app.request('/api/tree');
		expect(res.status).toBe(200);
		const body = (await res.json()) as { tree: { name: string }[] };
		expect(body.tree.map((n) => n.name)).toEqual(['sub']);
	});
});

describe('GET /:page (virtual mode)', () => {
	let documentRoot: string;
	let assetsRoot: string;
	let tmp: ({ path: string } & AsyncDisposable) | undefined;

	beforeEach(async () => {
		({ documentRoot, assetsRoot, tmp } = await makeTmpDocumentRoot());
	});

	afterEach(async () => {
		await tmp?.[Symbol.asyncDispose]();
	});

	test('serves an HTML page when the logical path is registered', async () => {
		await fs.writeFile(
			path.join(documentRoot, '1.html'),
			'---\npath: foo/about.html\n---\n<h1>About</h1>\n',
			'utf8',
		);
		const app = await buildApp(documentRoot, assetsRoot, { virtualTreeEnabled: true });

		const res = await app.request('/foo/about.html');
		expect(res.status).toBe(200);
		expect(res.headers.get('content-type') ?? '').toMatch(/html/i);
	});

	test('returns 404 when the logical path is not registered', async () => {
		await fs.writeFile(
			path.join(documentRoot, '1.html'),
			'---\npath: foo/about.html\n---\n<h1>About</h1>\n',
			'utf8',
		);
		const app = await buildApp(documentRoot, assetsRoot, { virtualTreeEnabled: true });

		const res = await app.request('/nope/missing.html');
		expect(res.status).toBe(404);
	});
});

describe('POST /api/content/create (virtual mode)', () => {
	let documentRoot: string;
	let assetsRoot: string;
	let tmp: ({ path: string } & AsyncDisposable) | undefined;

	beforeEach(async () => {
		({ documentRoot, assetsRoot, tmp } = await makeTmpDocumentRoot());
	});

	afterEach(async () => {
		await tmp?.[Symbol.asyncDispose]();
	});

	test('writes <id>.html with frontmatter and registers logical path', async () => {
		const app = await buildApp(documentRoot, assetsRoot, { virtualTreeEnabled: true });
		const res = await app.request('/api/content/create', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({
				id: '42.html',
				path: 'foo/new.html',
			}),
		});
		expect(res.status).toBe(200);

		const written = await fs.readFile(path.join(documentRoot, '42.html'), 'utf8');
		expect(written).toContain('path: foo/new.html');

		const treeRes = await app.request('/api/tree');
		const body = (await treeRes.json()) as { tree: { name: string }[] };
		expect(body.tree.map((n) => n.name)).toContain('foo');
	});

	test('accepts a leading-slash logical path and stores it in canonical form (regression)', async () => {
		// Real-world Front Matter pipelines often write `path: /foo.html`.
		// Without normalization, GET /:page lookups fail because Hono path
		// params arrive slash-less.
		const app = await buildApp(documentRoot, assetsRoot, { virtualTreeEnabled: true });
		const res = await app.request('/api/content/create', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ id: '42.html', path: '/foo/bar.html' }),
		});
		expect(res.status).toBe(200);

		const treeRes = await app.request('/api/tree');
		const body = (await treeRes.json()) as { tree: { name: string }[] };
		expect(body.tree.map((n) => n.name)).toContain('foo');

		// The same logical file is reachable via the slashless lookup too.
		const pageRes = await app.request('/foo/bar.html');
		expect(pageRes.status).toBe(200);
	});

	test('rejects with 400 when path normalizes to empty (e.g. "/")', async () => {
		const app = await buildApp(documentRoot, assetsRoot, { virtualTreeEnabled: true });
		const res = await app.request('/api/content/create', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ id: '42.html', path: '/' }),
		});
		expect(res.status).toBe(400);
		const before = await fs.readdir(documentRoot);
		// And no disk file was created for the rejected entry.
		expect(before).not.toContain('42.html');
	});

	test('answers a schema violation with 400 and the zod failure body', async () => {
		const app = await buildApp(documentRoot, assetsRoot, { virtualTreeEnabled: true });
		const res = await app.request('/api/content/create', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ id: 42 }),
		});
		expect(res.status).toBe(400);
		const body = (await res.json()) as {
			success: boolean;
			target: string;
			data: unknown;
			error: { name: string; message: string };
		};
		expect(body).toMatchObject({
			success: false,
			target: 'json',
			data: { id: 42 },
			error: { name: 'ZodError' },
		});
		expect(JSON.parse(body.error.message)).toHaveLength(2);
	});

	test('appends .html to the id when the caller omits the extension', async () => {
		const app = await buildApp(documentRoot, assetsRoot, { virtualTreeEnabled: true });
		const res = await app.request('/api/content/create', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ id: '42', path: 'foo.html' }),
		});
		expect(res.status).toBe(200);
		await fs.access(path.join(documentRoot, '42.html'));
	});

	test('writes the file successfully even when editableArea is set (regression: ENOENT on new files)', async () => {
		// Production projects almost always set editableArea to a CSS selector, but
		// saveContent's editableArea path tries to read the existing file first.
		// /api/content/create must short-circuit that path so new files don't ENOENT.
		const app = await buildApp(documentRoot, assetsRoot, {
			virtualTreeEnabled: true,
			editableArea: 'body',
		});
		const res = await app.request('/api/content/create', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ id: '7.html', path: 'home.html' }),
		});
		expect(res.status).toBe(200);

		const written = await fs.readFile(path.join(documentRoot, '7.html'), 'utf8');
		expect(written).toContain('path: home.html');
	});

	test('persists supplied content and frontmatter, while pathKey wins over a colliding frontmatter entry', async () => {
		const app = await buildApp(documentRoot, assetsRoot, { virtualTreeEnabled: true });
		const res = await app.request('/api/content/create', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({
				id: '5.html',
				path: 'docs/intro.html',
				content: '<article>Hello</article>',
				frontMatter: { title: 'Intro', path: 'wrong.html' },
			}),
		});
		expect(res.status).toBe(200);

		const written = await fs.readFile(path.join(documentRoot, '5.html'), 'utf8');
		expect(written).toContain('path: docs/intro.html');
		expect(written).toContain('title: Intro');
		expect(written).toContain('Hello');
	});

	test('rejects with 409 when logical path conflicts with an existing entry', async () => {
		await fs.writeFile(
			path.join(documentRoot, '1.html'),
			'---\npath: about.html\n---\n<h1>About</h1>\n',
			'utf8',
		);
		const app = await buildApp(documentRoot, assetsRoot, { virtualTreeEnabled: true });

		const res = await app.request('/api/content/create', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ id: '2.html', path: 'about.html' }),
		});
		expect(res.status).toBe(409);
		const body = (await res.json()) as { error?: string };
		expect(body.error).toMatch(/Conflicting logical paths/);
	});

	test('rejects with 409 and an id-centric message when id already exists on disk', async () => {
		await fs.writeFile(
			path.join(documentRoot, '1.html'),
			'---\npath: about.html\n---\n<h1>About</h1>\n',
			'utf8',
		);
		const app = await buildApp(documentRoot, assetsRoot, { virtualTreeEnabled: true });

		const res = await app.request('/api/content/create', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ id: '1.html', path: 'other.html' }),
		});
		expect(res.status).toBe(409);
		const body = (await res.json()) as { error?: string };
		// Must speak about the id collision, not "logical path conflict".
		expect(body.error).toMatch(/"1\.html" is already in use/);
		expect(body.error).toContain('about.html');
		expect(body.error).not.toMatch(/Conflicting logical paths/);
	});

	test.each([
		{ label: '../escape', id: '../escape' },
		{ label: '..\\escape (windows-style)', id: '..\\escape' },
		{ label: 'subdir/foo', id: 'subdir/foo' },
		{ label: '..', id: '..' },
		{ label: '.', id: '.' },
		{ label: 'leading-dot dotfile', id: '.hidden' },
		{ label: 'NUL byte', id: 'foo\0bar' },
	])(
		'rejects path-traversal id $label without writing outside documentRoot',
		async ({ id }) => {
			const app = await buildApp(documentRoot, assetsRoot, {
				virtualTreeEnabled: true,
			});
			const before = await fs.readdir(path.dirname(documentRoot));
			const res = await app.request('/api/content/create', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ id, path: 'evil.html' }),
			});
			expect(res.status).toBeGreaterThanOrEqual(400);
			expect(res.status).toBeLessThan(500);

			// Nothing was written outside the docRoot.
			const after = await fs.readdir(path.dirname(documentRoot));
			expect(after.toSorted()).toEqual(before.toSorted());
		},
	);

	test.each([
		{ label: 'leading "../"', logicalPath: '../foo.html' },
		{ label: 'interior ".."', logicalPath: 'foo/../bar.html' },
		{ label: 'leading "./"', logicalPath: './foo.html' },
		{ label: 'interior "."', logicalPath: 'foo/./bar.html' },
		{ label: 'just ".."', logicalPath: '..' },
		{ label: 'just "."', logicalPath: '.' },
		{ label: 'NUL byte', logicalPath: 'foo\0bar.html' },
	])(
		'rejects with 400 when logical path contains $label (regression: #755)',
		async ({ logicalPath }) => {
			// Without this guard the resolver registers e.g. "../foo.html" as a
			// logical key, but the browser silently normalizes the corresponding
			// `<a href>` away to "/foo.html", orphaning the disk file from the
			// editor UI.
			const app = await buildApp(documentRoot, assetsRoot, {
				virtualTreeEnabled: true,
			});
			const res = await app.request('/api/content/create', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ id: '42.html', path: logicalPath }),
			});
			expect(res.status).toBe(400);

			// And no disk file was created for the rejected entry.
			const inside = await fs.readdir(documentRoot);
			expect(inside).not.toContain('42.html');
		},
	);

	test('returns 400 when virtualTree mode is disabled', async () => {
		const app = await buildApp(documentRoot, assetsRoot, { virtualTreeEnabled: false });
		const res = await app.request('/api/content/create', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ id: '1.html', path: 'about.html' }),
		});
		expect(res.status).toBe(400);
	});
});

describe('POST /api/content (virtual mode, path change)', () => {
	let documentRoot: string;
	let assetsRoot: string;
	let tmp: ({ path: string } & AsyncDisposable) | undefined;

	beforeEach(async () => {
		({ documentRoot, assetsRoot, tmp } = await makeTmpDocumentRoot());
	});

	afterEach(async () => {
		await tmp?.[Symbol.asyncDispose]();
	});

	test('updates frontmatter path and reflects in tree without moving disk file', async () => {
		await fs.writeFile(
			path.join(documentRoot, '1.html'),
			'---\npath: about.html\n---\n<h1>About</h1>\n',
			'utf8',
		);
		const app = await buildApp(documentRoot, assetsRoot, { virtualTreeEnabled: true });

		const saveRes = await app.request('/api/content', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({
				path: 'about.html',
				content: '<h1>About</h1>',
				frontMatter: { path: 'company/about.html' },
			}),
		});
		expect(saveRes.status).toBe(200);

		// disk file at original id stays
		await fs.access(path.join(documentRoot, '1.html'));

		// tree now exposes the new logical path
		const treeRes = await app.request('/api/tree');
		const body = (await treeRes.json()) as { tree: { name: string }[] };
		expect(body.tree.map((n) => n.name)).toContain('company');
		expect(body.tree.map((n) => n.name)).not.toContain('about.html');
	});

	test('answers the new logical path when the save moves the page, so the tab can follow it', async () => {
		await fs.writeFile(
			path.join(documentRoot, '1.html'),
			'---\npath: about.html\n---\n<h1>About</h1>\n',
			'utf8',
		);
		const app = await buildApp(documentRoot, assetsRoot, { virtualTreeEnabled: true });

		const saveRes = await app.request('/api/content', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({
				path: 'about.html',
				content: '<h1>About</h1>',
				frontMatter: { path: 'company/about.html' },
			}),
		});

		expect(saveRes.status).toBe(200);
		const body = (await saveRes.json()) as { logicalPath: string };
		expect(body.logicalPath).toBe('/company/about.html');
	});

	test('keeps state unchanged when frontmatter omits the pathKey', async () => {
		await fs.writeFile(
			path.join(documentRoot, '1.html'),
			'---\npath: about.html\n---\n<h1>About</h1>\n',
			'utf8',
		);
		const app = await buildApp(documentRoot, assetsRoot, { virtualTreeEnabled: true });

		const saveRes = await app.request('/api/content', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({
				path: 'about.html',
				content: '<h1>About</h1>',
				frontMatter: { title: 'Renamed Title' },
			}),
		});
		expect(saveRes.status).toBe(200);

		const treeRes = await app.request('/api/tree');
		const body = (await treeRes.json()) as { tree: { name: string }[] };
		expect(body.tree.map((n) => n.name)).toEqual(['about.html']);
	});

	test('updates frontmatter path with a leading slash and reflects in tree (regression)', async () => {
		await fs.writeFile(
			path.join(documentRoot, '1.html'),
			'---\npath: about.html\n---\n<h1>About</h1>\n',
			'utf8',
		);
		const app = await buildApp(documentRoot, assetsRoot, { virtualTreeEnabled: true });

		const saveRes = await app.request('/api/content', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({
				path: 'about.html',
				content: '<h1>About</h1>',
				frontMatter: { path: '/company/about.html' },
			}),
		});
		expect(saveRes.status).toBe(200);

		const treeRes = await app.request('/api/tree');
		const body = (await treeRes.json()) as { tree: { name: string }[] };
		expect(body.tree.map((n) => n.name)).toContain('company');
	});

	test('rejects with 400 when frontmatter pathKey normalizes to empty (e.g. "/")', async () => {
		await fs.writeFile(
			path.join(documentRoot, '1.html'),
			'---\npath: about.html\n---\n<h1>About</h1>\n',
			'utf8',
		);
		const app = await buildApp(documentRoot, assetsRoot, { virtualTreeEnabled: true });

		const res = await app.request('/api/content', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({
				path: 'about.html',
				content: '<h1>About</h1>',
				frontMatter: { path: '/' },
			}),
		});
		expect(res.status).toBe(400);
	});

	test.each([
		{ label: 'leading "../"', value: '../foo.html' },
		{ label: 'interior ".."', value: 'foo/../bar.html' },
		{ label: 'leading "./"', value: './foo.html' },
		{ label: 'NUL byte', value: 'foo\0bar.html' },
	])(
		'rejects with 400 when frontmatter pathKey contains $label (regression: #755)',
		async ({ value }) => {
			await fs.writeFile(
				path.join(documentRoot, '1.html'),
				'---\npath: about.html\n---\n<h1>About</h1>\n',
				'utf8',
			);
			const app = await buildApp(documentRoot, assetsRoot, { virtualTreeEnabled: true });

			const res = await app.request('/api/content', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({
					path: 'about.html',
					content: '<h1>About</h1>',
					frontMatter: { path: value },
				}),
			});
			expect(res.status).toBe(400);

			// Tree must not have advanced to the rejected path.
			const treeRes = await app.request('/api/tree');
			const body = (await treeRes.json()) as { tree: { name: string }[] };
			expect(body.tree.map((n) => n.name)).toEqual(['about.html']);
		},
	);

	test('rejects with 400 when the lookup path itself contains ".." (regression: #755)', async () => {
		await fs.writeFile(
			path.join(documentRoot, '1.html'),
			'---\npath: about.html\n---\n<h1>About</h1>\n',
			'utf8',
		);
		const app = await buildApp(documentRoot, assetsRoot, { virtualTreeEnabled: true });

		const res = await app.request('/api/content', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({
				path: '../escape.html',
				content: '<h1>Evil</h1>',
			}),
		});
		expect(res.status).toBe(400);
	});

	test.each([
		{ label: 'empty string', value: '' },
		{ label: 'null', value: null },
		{ label: 'number', value: 42 },
		{ label: 'object', value: { nested: 'x' } },
	])('rejects with 400 when frontmatter pathKey is $label', async ({ value }) => {
		await fs.writeFile(
			path.join(documentRoot, '1.html'),
			'---\npath: about.html\n---\n<h1>About</h1>\n',
			'utf8',
		);
		const app = await buildApp(documentRoot, assetsRoot, { virtualTreeEnabled: true });

		const res = await app.request('/api/content', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({
				path: 'about.html',
				content: '<h1>About</h1>',
				frontMatter: { path: value },
			}),
		});
		expect(res.status).toBe(400);
	});

	test('rejects with 409 when path change conflicts with another logical path', async () => {
		await fs.writeFile(
			path.join(documentRoot, '1.html'),
			'---\npath: about.html\n---\n<h1>About</h1>\n',
			'utf8',
		);
		await fs.writeFile(
			path.join(documentRoot, '2.html'),
			'---\npath: contact.html\n---\n<h1>Contact</h1>\n',
			'utf8',
		);
		const app = await buildApp(documentRoot, assetsRoot, { virtualTreeEnabled: true });

		const res = await app.request('/api/content', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({
				path: 'about.html',
				content: '<h1>About</h1>',
				frontMatter: { path: 'contact.html' },
			}),
		});
		expect(res.status).toBe(409);
	});
});

describe('POST /api/content (virtual mode, 2-phase commit)', () => {
	let documentRoot: string;
	let assetsRoot: string;
	let tmp: ({ path: string } & AsyncDisposable) | undefined;

	beforeEach(async () => {
		({ documentRoot, assetsRoot, tmp } = await makeTmpDocumentRoot());
	});

	afterEach(async () => {
		await tmp?.[Symbol.asyncDispose]();
		vi.restoreAllMocks();
	});

	test('does not advance resolverState when saveContent fails', async () => {
		await fs.writeFile(
			path.join(documentRoot, '1.html'),
			'---\npath: about.html\n---\n<h1>About</h1>\n',
			'utf8',
		);
		const app = await buildApp(documentRoot, assetsRoot, { virtualTreeEnabled: true });

		// Make the next writeFile call fail (saveContent calls writeFile after Prettier).
		const writeSpy = vi
			.spyOn(fs, 'writeFile')
			.mockRejectedValueOnce(Object.assign(new Error('disk full'), { code: 'ENOSPC' }));

		let saveRes: Response;
		try {
			saveRes = await app.request('/api/content', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({
					path: 'about.html',
					content: '<h1>About</h1>',
					frontMatter: { path: 'company/about.html' },
				}),
			});
		} catch (error) {
			// Hono surfaces unhandled errors as a thrown promise; tolerate either shape.
			saveRes = new Response(String(error), { status: 500 });
		}

		expect(saveRes.status).toBeGreaterThanOrEqual(500);
		writeSpy.mockRestore();

		const treeRes = await app.request('/api/tree');
		const body = (await treeRes.json()) as { tree: { name: string }[] };
		// State must not have advanced to the new "company/" path.
		expect(body.tree.map((n) => n.name)).toEqual(['about.html']);
	});
});

describe('POST /api/content (virtual mode, concurrency)', () => {
	let documentRoot: string;
	let assetsRoot: string;
	let tmp: ({ path: string } & AsyncDisposable) | undefined;

	beforeEach(async () => {
		({ documentRoot, assetsRoot, tmp } = await makeTmpDocumentRoot());
	});

	afterEach(async () => {
		await tmp?.[Symbol.asyncDispose]();
	});

	test('serializes overlapping path-renames so neither update is lost', async () => {
		await fs.writeFile(
			path.join(documentRoot, '1.html'),
			'---\npath: about.html\n---\n<h1>About</h1>\n',
			'utf8',
		);
		await fs.writeFile(
			path.join(documentRoot, '2.html'),
			'---\npath: contact.html\n---\n<h1>Contact</h1>\n',
			'utf8',
		);
		const app = await buildApp(documentRoot, assetsRoot, { virtualTreeEnabled: true });

		// Fire both requests without awaiting, then await as a pair. Without the
		// state lock, the second write would observe the pre-A state and clobber
		// A's update.
		const a = app.request('/api/content', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({
				path: 'about.html',
				content: '<h1>About</h1>',
				frontMatter: { path: 'company/about.html' },
			}),
		});
		const b = app.request('/api/content', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({
				path: 'contact.html',
				content: '<h1>Contact</h1>',
				frontMatter: { path: 'company/contact.html' },
			}),
		});
		const [resA, resB] = await Promise.all([a, b]);
		expect(resA.status).toBe(200);
		expect(resB.status).toBe(200);

		const treeRes = await app.request('/api/tree');
		const body = (await treeRes.json()) as { tree: { name: string }[] };
		// Both renames must be reflected in the tree.
		expect(body.tree.map((n) => n.name).toSorted()).toEqual(['company']);
	});
});

describe('POST /api/content (non-virtual passthrough)', () => {
	let documentRoot: string;
	let assetsRoot: string;
	let tmp: ({ path: string } & AsyncDisposable) | undefined;

	beforeEach(async () => {
		({ documentRoot, assetsRoot, tmp } = await makeTmpDocumentRoot());
	});

	afterEach(async () => {
		await tmp?.[Symbol.asyncDispose]();
	});

	test('rejects ../escape.html in non-virtual mode without writing outside documentRoot', async () => {
		const app = await buildApp(documentRoot, assetsRoot, { virtualTreeEnabled: false });
		const before = await fs.readdir(path.dirname(documentRoot));
		const res = await app.request('/api/content', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({
				path: '../escape.html',
				content: '<h1>Evil</h1>',
			}),
		});
		expect(res.status).toBe(400);
		const after = await fs.readdir(path.dirname(documentRoot));
		expect(after.toSorted()).toEqual(before.toSorted());
	});

	test('returns 404 with a JSON error when the target file does not exist and createIfMissing is not set', async () => {
		const app = await buildApp(documentRoot, assetsRoot, {
			virtualTreeEnabled: false,
			editableArea: 'body',
		});

		const res = await app.request('/api/content', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({
				path: 'missing.html',
				content: '<body>new</body>',
			}),
		});
		expect(res.status).toBe(404);
		const body = (await res.json()) as { error: string };
		expect(body.error).toBe(`File not found: ${path.join(documentRoot, 'missing.html')}`);
		await expect(
			fs.access(path.join(documentRoot, 'missing.html')),
		).rejects.toMatchObject({ code: 'ENOENT' });
	});

	test('creates the target file from newFileContent when it does not exist and createIfMissing is true', async () => {
		const app = await buildApp(documentRoot, assetsRoot, {
			virtualTreeEnabled: false,
			editableArea: 'body',
		});

		const res = await app.request('/api/content', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({
				path: 'missing.html',
				content: '<p>new</p>',
				createIfMissing: true,
			}),
		});
		expect(res.status).toBe(200);
		const written = await fs.readFile(path.join(documentRoot, 'missing.html'), 'utf8');
		expect(written).toBe(
			'<!DOCTYPE html>\n<html>\n  <head></head>\n  <body>\n    <p>new</p>\n  </body>\n</html>\n',
		);
	});

	test('createIfMissing does not apply newFileContent to a file that already exists', async () => {
		await fs.writeFile(
			path.join(documentRoot, 'existing.html'),
			'<html><head><title>Kept</title></head><body><p>old</p></body></html>',
			'utf8',
		);
		const app = await buildApp(documentRoot, assetsRoot, {
			virtualTreeEnabled: false,
			editableArea: 'body',
		});

		const res = await app.request('/api/content', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({
				path: 'existing.html',
				content: '<p>new</p>',
				createIfMissing: true,
			}),
		});
		expect(res.status).toBe(200);
		const written = await fs.readFile(path.join(documentRoot, 'existing.html'), 'utf8');
		expect(written).toBe(
			'<html>\n  <head>\n    <title>Kept</title>\n  </head>\n  <body>\n    <p>new</p>\n  </body>\n</html>\n',
		);
	});

	test('writes file at the requested disk path when virtualTree is disabled', async () => {
		const app = await buildApp(documentRoot, assetsRoot, { virtualTreeEnabled: false });

		const res = await app.request('/api/content', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({
				path: 'plain.html',
				content: '<h1>Plain</h1>',
			}),
		});
		expect(res.status).toBe(200);
		const written = await fs.readFile(path.join(documentRoot, 'plain.html'), 'utf8');
		expect(written).toContain('<h1>Plain</h1>');
	});

	test('returns 400 with a JSON error when editableArea selector is not found in the existing file', async () => {
		await fs.writeFile(
			path.join(documentRoot, 'no-match.html'),
			'<body><main>old</main></body>\n',
			'utf8',
		);
		const app = await buildApp(documentRoot, assetsRoot, {
			virtualTreeEnabled: false,
			editableArea: '.missing-class',
		});

		const res = await app.request('/api/content', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({
				path: 'no-match.html',
				content: '<p>new</p>',
			}),
		});
		expect(res.status).toBe(400);
		const body = (await res.json()) as { error: string };
		expect(body.error).toBe('Editable area not found: .missing-class');

		const written = await fs.readFile(path.join(documentRoot, 'no-match.html'), 'utf8');
		expect(written).toBe('<body><main>old</main></body>\n');
	});

	test('preserves existing path-rename behavior with editableArea: "body"', async () => {
		await fs.writeFile(
			path.join(documentRoot, '1.html'),
			'---\npath: about.html\n---\n<body><main>old</main></body>\n',
			'utf8',
		);
		const app = await buildApp(documentRoot, assetsRoot, {
			virtualTreeEnabled: true,
			editableArea: 'body',
		});

		const res = await app.request('/api/content', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({
				path: 'about.html',
				content: '<main>new</main>',
				frontMatter: { path: 'company/about.html' },
			}),
		});
		expect(res.status).toBe(200);

		// Disk file is at the original id; logical tree reflects the new path.
		const written = await fs.readFile(path.join(documentRoot, '1.html'), 'utf8');
		expect(written).toContain('new');
		const treeRes = await app.request('/api/tree');
		const body = (await treeRes.json()) as { tree: { name: string }[] };
		expect(body.tree.map((n) => n.name)).toContain('company');
	});
});

describe('GET / (site root)', () => {
	let documentRoot: string;
	let assetsRoot: string;
	let tmp: ({ path: string } & AsyncDisposable) | undefined;

	beforeEach(async () => {
		({ documentRoot, assetsRoot, tmp } = await makeTmpDocumentRoot());
	});

	afterEach(async () => {
		await tmp?.[Symbol.asyncDispose]();
	});

	test('serves index.html from newFileContent without creating it when virtualTree is disabled (issue #966)', async () => {
		const app = await buildApp(documentRoot, assetsRoot, {
			virtualTreeEnabled: false,
			editableArea: 'body',
		});

		const res = await app.request('/');
		expect(res.status).toBe(200);
		expect(await res.text()).toContain(
			'<input type="hidden" id="is-new-file" value="true"/>',
		);

		await expect(fs.access(path.join(documentRoot, 'index.html'))).rejects.toMatchObject({
			code: 'ENOENT',
		});
	});

	test('does not mark an existing page as new', async () => {
		await fs.writeFile(
			path.join(documentRoot, 'index.html'),
			'<!doctype html><html><body><h1>Home</h1></body></html>',
			'utf8',
		);
		const app = await buildApp(documentRoot, assetsRoot, {
			virtualTreeEnabled: false,
			editableArea: 'body',
		});

		const res = await app.request('/');
		expect(await res.text()).toContain(
			'<input type="hidden" id="is-new-file" value="false"/>',
		);
	});

	test('creates index.html from newFileContent on the first save of the site root', async () => {
		const app = await buildApp(documentRoot, assetsRoot, {
			virtualTreeEnabled: false,
			editableArea: 'body',
		});

		await app.request('/');

		const res = await app.request('/api/content', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({
				path: '/',
				content: '<h1>Home</h1>',
				createIfMissing: true,
			}),
		});
		expect(res.status).toBe(200);

		const written = await fs.readFile(path.join(documentRoot, 'index.html'), 'utf8');
		expect(written).toContain('<h1>Home</h1>');
	});

	test('serves the file mapped to indexFileName when virtualTree is enabled', async () => {
		await fs.writeFile(
			path.join(documentRoot, '1.html'),
			'---\npath: index.html\n---\n<h1>Home</h1>\n',
			'utf8',
		);
		const app = await buildApp(documentRoot, assetsRoot, { virtualTreeEnabled: true });

		const res = await app.request('/');
		expect(res.status).toBe(200);
	});

	test('returns 404 when virtualTree is enabled and no file maps to indexFileName', async () => {
		const app = await buildApp(documentRoot, assetsRoot, { virtualTreeEnabled: true });

		const res = await app.request('/');
		expect(res.status).toBe(404);
	});
});

describe('GET /:page (non-virtual fallthrough)', () => {
	let documentRoot: string;
	let assetsRoot: string;
	let tmp: ({ path: string } & AsyncDisposable) | undefined;

	beforeEach(async () => {
		({ documentRoot, assetsRoot, tmp } = await makeTmpDocumentRoot());
	});

	afterEach(async () => {
		await tmp?.[Symbol.asyncDispose]();
	});

	test('serves an existing disk file as HTML when virtualTree is disabled', async () => {
		await fs.writeFile(path.join(documentRoot, 'home.html'), '<h1>Home</h1>', 'utf8');
		const app = await buildApp(documentRoot, assetsRoot, { virtualTreeEnabled: false });

		const res = await app.request('/home.html');
		expect(res.status).toBe(200);
		expect(res.headers.get('content-type') ?? '').toMatch(/html/i);
	});
});

describe('POST /api/content — a save from older content (Agent Hub disabled)', () => {
	let documentRoot: string;
	let assetsRoot: string;
	let tmp: ({ path: string } & AsyncDisposable) | undefined;

	beforeEach(async () => {
		({ documentRoot, assetsRoot, tmp } = await makeTmpDocumentRoot());
		await fs.writeFile(
			path.join(documentRoot, 'index.html'),
			'<!doctype html><html><body><h1>Home</h1></body></html>',
			'utf8',
		);
	});

	afterEach(async () => {
		await tmp?.[Symbol.asyncDispose]();
	});

	/**
	 * @param app
	 * @param body
	 */
	function save(app: Pick<TestApp, 'request'>, body: Record<string, unknown>) {
		return app.request('/api/content', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ path: '/index.html', ...body }),
		});
	}

	/**
	 * @param app
	 */
	async function servedHash(app: Pick<TestApp, 'request'>) {
		const res = await app.request('/');
		const html = await res.text();
		return /id="content-hash" value="([^"]+)"/.exec(html)?.[1];
	}

	test('the page carries the hash of the content it was served from', async () => {
		const app = await buildApp(documentRoot, assetsRoot, {
			virtualTreeEnabled: false,
			editableArea: 'body',
		});

		expect(await servedHash(app)).toMatch(/^[0-9a-f]+$/);
	});

	test('a save whose baseHash matches disk is written and returns the new hash', async () => {
		const app = await buildApp(documentRoot, assetsRoot, {
			virtualTreeEnabled: false,
			editableArea: 'body',
		});
		const baseHash = await servedHash(app);

		const res = await save(app, { content: '<h1>Saved</h1>', baseHash });

		expect(res.status).toBe(200);
		const body = (await res.json()) as { contentHash?: string };
		expect(body.contentHash).toMatch(/^[0-9a-f]+$/);
		expect(body.contentHash).not.toBe(baseHash);
	});

	test('a save whose baseHash no longer matches disk is rejected, leaving disk untouched', async () => {
		const app = await buildApp(documentRoot, assetsRoot, {
			virtualTreeEnabled: false,
			editableArea: 'body',
		});
		const baseHash = await servedHash(app);
		const first = await save(app, { content: '<h1>Saved first</h1>' });
		expect(first.status).toBe(200);
		const savedFile = await fs.readFile(path.join(documentRoot, 'index.html'), 'utf8');

		const res = await save(app, {
			content: '<h1>Saved from older content</h1>',
			baseHash,
		});

		expect(res.status).toBe(409);
		expect(((await res.json()) as { error: string }).error).toBe('conflict');
		expect(await fs.readFile(path.join(documentRoot, 'index.html'), 'utf8')).toBe(
			savedFile,
		);
	});

	test('a file that cannot be read is not reported as changed elsewhere (no 409)', async () => {
		const app = await buildApp(documentRoot, assetsRoot, {
			virtualTreeEnabled: false,
			editableArea: 'body',
		});
		const baseHash = await servedHash(app);
		await fs.chmod(path.join(documentRoot, 'index.html'), 0o000);

		try {
			const res = await save(app, { content: '<h1>Saved</h1>', baseHash });

			expect(res.status).not.toBe(409);
		} finally {
			await fs.chmod(path.join(documentRoot, 'index.html'), 0o644);
		}
	});

	test('a save without a baseHash is written as before', async () => {
		const app = await buildApp(documentRoot, assetsRoot, {
			virtualTreeEnabled: false,
			editableArea: 'body',
		});

		const res = await save(app, { content: '<h1>Saved</h1>' });
		expect(res.status).toBe(200);
	});
});

describe('JavaScript Front Matter (---js)', () => {
	let documentRoot: string;
	let assetsRoot: string;
	let tmp: ({ path: string } & AsyncDisposable) | undefined;
	const probe = globalThis as { bgeLocalProbe?: boolean };
	const source =
		'---js\n{ title: (globalThis.bgeLocalProbe = true, "A") }\n---\n<main><h1>JS</h1></main>\n';

	beforeEach(async () => {
		({ documentRoot, assetsRoot, tmp } = await makeTmpDocumentRoot());
		await fs.writeFile(path.join(documentRoot, 'js.html'), source, 'utf8');
	});

	afterEach(async () => {
		delete probe.bgeLocalProbe;
		await tmp?.[Symbol.asyncDispose]();
	});

	test('opening the page answers 422 with the reason, without running it', async () => {
		const app = await buildApp(documentRoot, assetsRoot, {
			virtualTreeEnabled: false,
			editableArea: 'main',
		});

		const res = await app.request('/js.html');

		expect(res.status).toBe(422);
		expect(await res.text()).toContain('JavaScript Front Matter');
		expect(probe.bgeLocalProbe).toBeUndefined();
	});

	test('saving the page answers 422 with the reason, and leaves the file as is', async () => {
		const app = await buildApp(documentRoot, assetsRoot, {
			virtualTreeEnabled: false,
			editableArea: 'main',
		});

		const res = await app.request('/api/content', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({
				path: 'js.html',
				content: '<h1>Edited</h1>',
				frontMatter: {},
			}),
		});

		expect(res.status).toBe(422);
		expect(((await res.json()) as { error: string }).error).toContain(
			'JavaScript Front Matter',
		);
		expect(probe.bgeLocalProbe).toBeUndefined();
		expect(await fs.readFile(path.join(documentRoot, 'js.html'), 'utf8')).toBe(source);
	});
});

describe('POST /api/content keeps the Front Matter as written in the file', () => {
	let documentRoot: string;
	let assetsRoot: string;
	let tmp: ({ path: string } & AsyncDisposable) | undefined;
	// saveContent formats the page with Prettier, which also sets the kind of quotes of the
	// Front Matter by the project's config (double quotes by default, as here)
	const frontMatter =
		'title: "A"\ndate: 2026-01-15\nupdated: 2026-01-15T03:00:00+09:00\ndraft: yes\n';

	beforeEach(async () => {
		({ documentRoot, assetsRoot, tmp } = await makeTmpDocumentRoot());
		await fs.writeFile(
			path.join(documentRoot, 'page.html'),
			`---\n${frontMatter}---\n<main><h1>A</h1></main>\n`,
			'utf8',
		);
	});

	afterEach(async () => {
		await tmp?.[Symbol.asyncDispose]();
	});

	test('the data the editor sends leaves the Front Matter as it was', async () => {
		const app = await buildApp(documentRoot, assetsRoot, {
			virtualTreeEnabled: false,
			editableArea: 'main',
		});
		const data = {
			title: 'A',
			date: '2026-01-15',
			updated: '2026-01-15T03:00:00+09:00',
			draft: 'yes',
		};

		const res = await app.request('/api/content', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({
				path: 'page.html',
				content: '<h1>B</h1>',
				frontMatter: data,
			}),
		});

		expect(res.status).toBe(200);
		const saved = await fs.readFile(path.join(documentRoot, 'page.html'), 'utf8');
		expect(saved.slice(0, frontMatter.length + 8)).toBe(`---\n${frontMatter}---\n`);
		expect(saved).toContain('<h1>B</h1>');
	});
});

describe('POST /api/content when an external editor saves right after it', () => {
	let documentRoot: string;
	let assetsRoot: string;
	let tmp: ({ path: string } & AsyncDisposable) | undefined;

	beforeEach(async () => {
		({ documentRoot, assetsRoot, tmp } = await makeTmpDocumentRoot());
	});

	afterEach(async () => {
		await tmp?.[Symbol.asyncDispose]();
	});

	test('answers the hash of what it wrote, so the next save from the tab is refused', async () => {
		const filePath = path.join(documentRoot, 'a.html');
		await fs.writeFile(filePath, '<p>original</p>', 'utf8');
		const app = await buildApp(documentRoot, assetsRoot, { virtualTreeEnabled: false });
		const save = (body: Record<string, unknown>) =>
			app.request('/api/content', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ path: 'a.html', ...body }),
			});
		using external = externalSaveAfterWrite(filePath);

		const first = await save({ content: '<p>from the tab</p>' });
		const { contentHash } = (await first.json()) as { contentHash: string };
		const second = await save({ content: '<p>again</p>', baseHash: contentHash });

		expect(contentHash).toBe(external.writtenHash());
		expect(second.status).toBe(409);
	});
});

describe('createApp with a store of its own', () => {
	let tmp: TmpRoots | undefined;

	afterEach(async () => {
		await tmp?.[Symbol.asyncDispose]();
	});

	test('writes under the lock of that store', async () => {
		tmp = await makeTmpRoots('bge-route-store-', { pages: { 'a.html': '<p>a</p>' } });
		const store = createResolverStateStore(null);
		const app = createApp({
			config: makeLocalServerConfig({
				documentRoot: tmp.documentRoot,
				editableArea: null,
				agent: { enabled: false },
			}),
			store,
		});
		const gate = Promise.withResolvers<void>();
		const held = store.withStateLock(() => gate.promise);
		let answered = false;

		const save = Promise.resolve(
			app.request('/api/content', {
				method: 'POST',
				headers: { 'content-type': 'application/json', host: 'localhost' },
				body: JSON.stringify({ path: '/a.html', content: '<p>b</p>' }),
			}),
		).then((res) => {
			answered = true;
			return res;
		});
		await new Promise((resolve) => setTimeout(resolve, 200));
		const answeredWhileHeld = answered;
		gate.resolve();
		await held;

		expect(answeredWhileHeld).toBe(false);
		const res = await save;
		expect(res.status).toBe(200);
	});
});
