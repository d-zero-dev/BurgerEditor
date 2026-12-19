import type { CliContext } from './context.js';
import type { BlockCatalog } from '@burger-editor/core';
import type { BurgerEditorConfig } from '@burger-editor/file-io';

import fs from 'node:fs/promises';
import path from 'node:path';

import { defaultCatalog, items } from '@burger-editor/blocks';
import { itemImport } from '@burger-editor/core';
import { mkdtempDisposable } from '@d-zero/shared/mkdtemp-disposable';
// dom-shim side-effect — must come before any handler call that touches DOMParser.
import '@burger-editor/file-io';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { chmodScoped } from './__tests__/disposables.js';
import {
	PageAlreadyExistsError,
	blockDelete,
	blockDuplicate,
	blockEnsureId,
	blockGet,
	blockInsert,
	blockMove,
	blockReplace,
	catalogGet,
	catalogList,
	configResolve,
	containerOptionsList,
	frontMatterGet,
	frontMatterSet,
	itemList,
	itemSchema,
	itemUpdate,
	pageConcat,
	pageCopy,
	pageCreate,
	pageDelete,
	pageGet,
	pageList,
	pageRename,
	readBlocks,
	styleOptionsList,
} from './handlers.js';

const EDITABLE_AREA = '.content';

// Fragment-style page with two blocks under `.content`.
/**
 *
 */
function samplePageHtml(): string {
	return `---
title: 'Test Page'
---
<div class="content">
	<div data-bge-name="h2" data-bge-container="inline:immutable">
		<div data-bge-container-frame>
			<div data-bge-group>
				<div data-bge-item>
					<div data-bgi="title-h2" data-bgi-ver="0.0.0"><h2 data-bge="title-h2">最初の見出し</h2></div>
				</div>
			</div>
		</div>
	</div>
	<div data-bge-name="wysiwyg" data-bge-container="grid:1">
		<div data-bge-container-frame>
			<div data-bge-group>
				<div data-bge-item>
					<div data-bgi="wysiwyg" data-bgi-ver="0.0.0"><div data-bge="wysiwyg"><p>本文1</p></div></div>
				</div>
			</div>
		</div>
	</div>
</div>`;
}

/**
 *
 * @param documentRoot
 * @param assetsRoot
 * @param overrides
 */
function makeConfig(
	documentRoot: string,
	assetsRoot: string,
	overrides: Partial<BurgerEditorConfig> = {},
): BurgerEditorConfig {
	const catalog: BlockCatalog = overrides.catalog ?? defaultCatalog;
	return {
		version: 'test',
		port: 0,
		host: 'localhost',
		documentRoot,
		assetsRoot,
		lang: 'en',
		stylesheets: [],
		classList: [],
		editableArea: EDITABLE_AREA,
		indexFileName: 'index.html',
		filesDir: {
			image: { serverPath: assetsRoot, clientPath: '/' },
			pdf: { serverPath: assetsRoot, clientPath: '/' },
			video: { serverPath: assetsRoot, clientPath: '/' },
			audio: { serverPath: assetsRoot, clientPath: '/' },
			other: { serverPath: assetsRoot, clientPath: '/' },
		},
		sampleImagePath: '/sample.png',
		sampleFilePath: '/sample.pdf',
		googleMapsApiKey: null,
		open: false,
		newFileContent: `---
title: 'New Page'
---
<div class="content"></div>`,
		catalog,
		enableImportBlock: false,
		healthCheck: { enabled: false, interval: 0, retryCount: 0 },
		virtualTree: { enabled: false, pathKey: 'path' },
		agent: { enabled: true },
		...overrides,
	};
}

let tmp: ({ path: string } & AsyncDisposable) | null = null;
let docRoot = '';
let assetsRoot = '';
let ctx: CliContext = {} as CliContext;

beforeEach(async () => {
	tmp = await mkdtempDisposable('bge-cli-handlers-');
	docRoot = path.join(tmp.path, 'src');
	assetsRoot = path.join(tmp.path, 'public');
	await fs.mkdir(docRoot, { recursive: true });
	await fs.mkdir(assetsRoot, { recursive: true });
	await fs.writeFile(path.join(docRoot, 'about.html'), samplePageHtml(), 'utf8');
	ctx = {
		config: makeConfig(docRoot, assetsRoot),
		configPath: null,
		resolverState: null,
		invalidPages: [],
	};
});

afterEach(async () => {
	await tmp?.[Symbol.asyncDispose]();
});

describe('catalog handlers', () => {
	test('catalogList returns every block definition with its category and label', () => {
		const result = catalogList(ctx);
		expect(result.catalogs.length).toBeGreaterThan(0);
		const h2 = result.catalogs.find((c) => c.name === 'h2');
		expect(h2).toBeDefined();
		expect(h2?.category).toBe('見出し');
		expect(h2?.label).toBe('大見出し');
	});

	test('catalogGet returns a single definition by name', () => {
		const result = catalogGet(ctx, 'wysiwyg');
		expect(result.definition.name).toBe('wysiwyg');
		expect(result.label).toBe('テキスト');
	});

	test('catalogGet includes a ready-to-insert template with expanded items and data shape', () => {
		// The raw `definition.items` is just item names; the `template`
		// field expands each to `{name, data: {<camelKey>: ""}}` so an
		// agent can pass it straight to `block-insert --spec` without
		// reverse-engineering the dataKeys.
		const result = catalogGet(ctx, 'h2');
		expect(result.template).toMatchObject({
			catalog: 'h2',
			items: [[{ name: 'title-h2', data: { titleH2: '' } }]],
		});
		expect(result.template.containerProps).toBeDefined();
	});

	test('catalogGet template for the `wysiwyg` catalog expands the wysiwyg data slot (regression)', () => {
		// Was broken in the editor-regex era: dataKeys for wysiwyg returned []
		// because <bge-wysiwyg-editor> isn't <input|select|textarea>, so the
		// template included `data: {}` and the agent's `block-insert --spec
		// <template>` rendered an empty body.
		const result = catalogGet(ctx, 'wysiwyg');
		expect(result.template.items).toEqual([[{ name: 'wysiwyg', data: { wysiwyg: '' } }]]);
	});

	test('catalogGet template for the `image` catalog expands ALL image data-bge slots, no `[]` suffix', () => {
		// Was broken: editor.html has name="bge-path[]" etc. and the old
		// kebabToCamel preserved the brackets. Now driven by template
		// data-bge, the data shape is the full frozen-patty key set.
		const result = catalogGet(ctx, 'image');
		const item = result.template.items[0]![0] as {
			name: string;
			data: Record<string, unknown>;
		};
		expect(item.name).toBe('image');
		expect(Object.keys(item.data).toSorted()).toEqual([
			'alt',
			'aspectRatio',
			'caption',
			'command',
			'height',
			'href',
			'loading',
			'media',
			'node',
			'path',
			'scale',
			'scaleType',
			'style',
			'target',
			'width',
		]);
		// No bracket suffix on any key — pin the format too.
		expect(Object.keys(item.data).some((k) => k.includes('['))).toBe(false);
	});

	test('catalogGet throws on an unknown catalog name', () => {
		expect(() => catalogGet(ctx, 'nope')).toThrow(/Unknown catalog block name: "nope"/);
	});
});

describe('item handlers', () => {
	test('itemList returns the canonical item name set', () => {
		const result = itemList();
		expect(result.items).toContain('title-h2');
		expect(result.items).toContain('wysiwyg');
		expect(result.items).toContain('image');
	});

	test('itemSchema returns template and data fields for a known item', () => {
		const result = itemSchema('title-h2');
		expect(result.name).toBe('title-h2');
		expect(result.template).toContain('data-bge="title-h2"');
		expect(result.fields).toContain('titleH2');
	});

	test('itemSchema dataKeys derives from template data-bge attrs (the runtime contract)', () => {
		// Pin the template-based derivation. For simple items editor.name and
		// template.data-bge agree; for wysiwyg / image / details they diverge,
		// and template is the source of truth.
		expect(itemSchema('title-h2').dataKeys).toEqual(['titleH2']);
		expect(itemSchema('hr').dataKeys).toEqual(['kind']);
	});

	test('itemSchema wysiwyg.dataKeys uses the template, not the <bge-wysiwyg-editor> custom element in editor.html', () => {
		// Regression: the old editor-regex implementation matched only
		// <input|select|textarea>, so wysiwyg.dataKeys was [] even though the
		// runtime data key is 'wysiwyg' per <div data-bge="wysiwyg">.
		const result = itemSchema('wysiwyg');
		expect(result.dataKeys).toEqual(['wysiwyg']);
	});

	test('itemSchema image.dataKeys pins the exact frozen-patty key set (no `[]`, no missing slots)', () => {
		// Regression: editor.html has name="bge-path[]" / "bge-alt[]" etc.;
		// the old kebabToCamel preserved the literal `[]` suffix, producing
		// invalid keys like 'path[]'. Pin the EXACT set so future frozen-patty
		// changes that drop a key (or add a stray one) are caught.
		const result = itemSchema('image');
		expect([...result.dataKeys].toSorted()).toEqual([
			'alt',
			'aspectRatio',
			'caption',
			'command',
			'height',
			'href',
			'loading',
			'media',
			'node',
			'path',
			'scale',
			'scaleType',
			'style',
			'target',
			'width',
		]);
	});

	test('itemSchema details.dataKeys captures the bge-wysiwyg-editor content slot', () => {
		// Regression: details has <bge-wysiwyg-editor name="bge-content"> which
		// the old regex missed. Template-derived keys include 'content'.
		const result = itemSchema('details');
		expect(result.dataKeys).toContain('open');
		expect(result.dataKeys).toContain('summary');
		expect(result.dataKeys).toContain('content');
	});

	test('itemSchema throws on an unknown item name', () => {
		expect(() => itemSchema('nonexistent')).toThrow(/Unknown item: "nonexistent"/);
	});
});

describe('config handler', () => {
	test('configResolve summarises the active config', () => {
		const result = configResolve(ctx);
		expect(result.documentRoot).toBe(docRoot);
		expect(result.editableArea).toBe(EDITABLE_AREA);
		expect(result.virtualTree.enabled).toBe(false);
	});
});

describe('container options handler', () => {
	test('containerOptionsList enumerates the container layout vocabulary', async () => {
		const result = await containerOptionsList(ctx);
		expect(result.types).toEqual(['grid', 'inline', 'float']);
		expect(result.gridOptions.columns).toEqual([1, 2, 3, 4, 5]);
		expect(result.inlineOptions.justify).toContain('center');
	});

	test('containerOptionsList lists the wrap-width presets as containerProps.repeatMinInlineSize values', async () => {
		const result = await containerOptionsList(ctx);
		expect(result.gridOptions.repeatMinInlineSizeVariants).toEqual([
			'small',
			'medium',
			'large',
		]);
	});

	test('containerOptionsList includes wrap-width presets added by a project stylesheet', async () => {
		await fs.writeFile(
			path.join(assetsRoot, 'presets.css'),
			'[data-bge-container] { --bge-repeat-min-inline-size--xlarge: 800px; }',
			'utf8',
		);
		const result = await containerOptionsList({
			...ctx,
			config: makeConfig(docRoot, assetsRoot, { stylesheets: ['/presets.css'] }),
		});
		expect(result.gridOptions.repeatMinInlineSizeVariants).toEqual([
			'small',
			'medium',
			'large',
			'xlarge',
		]);
	});
});

describe('page handlers', () => {
	test('pageList returns a tree rooted at documentRoot', async () => {
		const result = await pageList(ctx);
		expect(result.documentRoot).toBe(docRoot);
		const names = result.tree.map((e) => e.name);
		expect(names).toContain('about.html');
	});

	test('pageList surfaces invalidPages from the resolver context', async () => {
		const ctxWithInvalid = {
			...ctx,
			invalidPages: [
				{
					file: '310010.html',
					reason: 'missing-key' as const,
					message: 'Front matter "path" missing in 310010.html',
				},
			],
		};
		const result = await pageList(ctxWithInvalid);
		expect(result.invalidPages).toHaveLength(1);
		expect(result.invalidPages[0]!.file).toBe('310010.html');
	});

	test('pageGet returns Front Matter and content', async () => {
		const result = await pageGet(ctx, 'about.html');
		expect(result.frontMatter.title).toBe('Test Page');
		expect(result.hasFrontMatter).toBe(true);
		expect(result.content).toContain('class="content"');
	});

	test('pageCreate writes a new file from the configured template', async () => {
		await pageCreate(ctx, 'fresh.html', { frontMatter: { title: 'Fresh' } });
		const raw = await fs.readFile(path.join(docRoot, 'fresh.html'), 'utf8');
		expect(raw).toContain('title: Fresh');
		expect(raw).toContain('class="content"');
	});

	test('pageCreate refuses to overwrite an existing page', async () => {
		await expect(pageCreate(ctx, 'about.html')).rejects.toThrow(/already exists/);
	});

	test('pageCreate is atomic — concurrent calls produce exactly one success', async () => {
		// Pins the fs.writeFile flag:'wx' fix. The previous access-then-write
		// implementation could let two concurrent calls both pass the check
		// and silently overwrite each other.
		const results = await Promise.allSettled([
			pageCreate(ctx, 'race.html', { frontMatter: { title: 'A' } }),
			pageCreate(ctx, 'race.html', { frontMatter: { title: 'B' } }),
		]);
		const fulfilled = results.filter((r) => r.status === 'fulfilled');
		const rejected = results.filter((r) => r.status === 'rejected');
		expect(fulfilled).toHaveLength(1);
		expect(rejected).toHaveLength(1);
		expect((rejected[0] as PromiseRejectedResult).reason).toBeInstanceOf(Error);
		expect((rejected[0] as PromiseRejectedResult).reason.message).toMatch(
			/already exists/,
		);
	});

	test('pageCreate seeds the page with the supplied initial blocks', async () => {
		await pageCreate(ctx, 'seeded.html', {
			blocks: [
				{
					catalog: 'h2',
					items: [[{ name: 'title-h2', data: { titleH2: 'シード見出し' } }]],
				},
			],
		});
		const raw = await fs.readFile(path.join(docRoot, 'seeded.html'), 'utf8');
		expect(raw).toContain('data-bge-name="h2"');
		expect(raw).toContain('シード見出し');
	});

	test('pageDelete removes the file', async () => {
		await pageDelete(ctx, 'about.html');
		await expect(fs.access(path.join(docRoot, 'about.html'))).rejects.toThrow();
	});

	test('pageRename moves the file to a new path', async () => {
		await pageRename(ctx, 'about.html', 'company/about.html');
		await expect(fs.access(path.join(docRoot, 'about.html'))).rejects.toThrow();
		await expect(
			fs.access(path.join(docRoot, 'company/about.html')),
		).resolves.toBeUndefined();
	});

	// chmod 0o555 has no effect for the root user (CI runs as root in some
	// containers), so the rename would succeed instead of throwing EACCES.
	// Skip this OS-permission-dependent check in that case — the same rethrow
	// branch is covered independent of OS permissions by the fs.link-mocked
	// test below ('rethrows a non-EEXIST/EXDEV error from fs.link as-is').
	const isRoot = process.getuid?.() === 0;
	test.skipIf(isRoot)(
		'pageRename cleans up freshly-created target directories when rename fails',
		async () => {
			// chmod 0o555 makes the parent dir read+execute-only — mkdir succeeds
			// (we create children of THAT parent's children, which is allowed
			// because mkdir checks ancestor permission), but renameNoClobber's
			// fs.link INTO a path under the readonly tree fails with EACCES.
			// Verifies rollback on a real OS-level rethrown error, not just the
			// mocked one below.
			const readonlyParent = path.join(docRoot, 'readonly');
			await fs.mkdir(readonlyParent);
			await using _ = await chmodScoped(readonlyParent, 0o555);
			await expect(
				pageRename(ctx, 'about.html', 'readonly/nested/deeper/new.html'),
			).rejects.toThrow();
			// `readonly/nested/deeper` must NOT remain on disk.
			await expect(fs.access(path.join(readonlyParent, 'nested'))).rejects.toMatchObject({
				code: 'ENOENT',
			});
		},
	);

	test('pageRename rethrows a non-EEXIST/EXDEV error from fs.link as-is (permission-independent)', async () => {
		// Independent of OS/root permissions (unlike the chmod-based test above):
		// mock fs.link directly so this rethrow branch is always exercised, in
		// CI containers that run as root too.
		const linkSpy = vi.spyOn(fs, 'link').mockImplementationOnce(() => {
			return Promise.reject(Object.assign(new Error('mocked EPERM'), { code: 'EPERM' }));
		});
		try {
			await expect(pageRename(ctx, 'about.html', 'moved.html')).rejects.toMatchObject({
				code: 'EPERM',
			});
			// Nothing renamed — the source must still be exactly where it was.
			await expect(fs.access(path.join(docRoot, 'about.html'))).resolves.toBeUndefined();
		} finally {
			linkSpy.mockRestore();
		}
	});

	test('pageRename falls back to check-then-rename on EXDEV (cross-device) and still moves the file', async () => {
		const linkSpy = vi.spyOn(fs, 'link').mockImplementationOnce(() => {
			return Promise.reject(Object.assign(new Error('mocked EXDEV'), { code: 'EXDEV' }));
		});
		try {
			await pageRename(ctx, 'about.html', 'moved-cross-device.html');
			await expect(fs.access(path.join(docRoot, 'about.html'))).rejects.toThrow();
			await expect(
				fs.access(path.join(docRoot, 'moved-cross-device.html')),
			).resolves.toBeUndefined();
		} finally {
			linkSpy.mockRestore();
		}
	});

	test('pageRename EXDEV fallback still refuses to clobber an existing destination', async () => {
		await pageCreate(ctx, 'taken-cross-device.html');
		const linkSpy = vi.spyOn(fs, 'link').mockImplementationOnce(() => {
			return Promise.reject(Object.assign(new Error('mocked EXDEV'), { code: 'EXDEV' }));
		});
		try {
			await expect(
				pageRename(ctx, 'about.html', 'taken-cross-device.html'),
			).rejects.toThrow(PageAlreadyExistsError);
		} finally {
			linkSpy.mockRestore();
		}
	});

	test('pageCopy duplicates the file', async () => {
		await pageCopy(ctx, 'about.html', 'about-copy.html');
		const original = await fs.readFile(path.join(docRoot, 'about.html'), 'utf8');
		const copy = await fs.readFile(path.join(docRoot, 'about-copy.html'), 'utf8');
		expect(copy).toBe(original);
	});

	test('pageConcat rejects an empty sources array to match the MCP page_concat schema', async () => {
		await expect(pageConcat(ctx, 'about.html', [])).rejects.toThrow(
			/at least one source/,
		);
	});

	test('pageConcat rejects when a source path does not exist and does NOT auto-create it', async () => {
		// loadContent would silently create missing files via newFileContent —
		// fine for target, dangerous for source. The handler must reject AND
		// leave no stray file on disk.
		await expect(pageConcat(ctx, 'about.html', ['no-such-source.html'])).rejects.toThrow(
			/source does not exist/,
		);
		await expect(
			fs.access(path.join(docRoot, 'no-such-source.html')),
		).rejects.toMatchObject({ code: 'ENOENT' });
	});

	test('pageConcat appends source editable content onto the target', async () => {
		// Set up a second page with one h2 block.
		await pageCreate(ctx, 'extra.html', {
			frontMatter: { title: 'Extra' },
			blocks: [
				{
					catalog: 'h2',
					items: [[{ name: 'title-h2', data: { titleH2: '追加見出し' } }]],
				},
			],
		});

		await pageConcat(ctx, 'about.html', ['extra.html']);
		const blocks = await readBlocks(ctx, 'about.html');
		const names = blocks.map((b) => b.data.name);
		// Original target had [h2, wysiwyg]; after concat we expect the
		// source's h2 appended → [h2, wysiwyg, h2].
		expect(names).toEqual(['h2', 'wysiwyg', 'h2']);
	});

	test('pageRename refuses to clobber an existing destination', async () => {
		await pageCreate(ctx, 'taken.html');
		await expect(pageRename(ctx, 'about.html', 'taken.html')).rejects.toThrow(
			PageAlreadyExistsError,
		);
		// Neither file changed.
		await expect(fs.access(path.join(docRoot, 'about.html'))).resolves.toBeUndefined();
	});

	test('pageCopy refuses to clobber an existing destination', async () => {
		await pageCreate(ctx, 'taken.html');
		await expect(pageCopy(ctx, 'about.html', 'taken.html')).rejects.toThrow(
			PageAlreadyExistsError,
		);
	});

	test('pageCreate refusal is a PageAlreadyExistsError', async () => {
		await expect(pageCreate(ctx, 'about.html')).rejects.toThrow(PageAlreadyExistsError);
	});
});

describe('front matter handlers', () => {
	test('frontMatterGet returns the parsed Front Matter', async () => {
		const result = await frontMatterGet(ctx, 'about.html');
		expect(result.frontMatter).toEqual({ title: 'Test Page' });
	});

	test('frontMatterSet merges by default', async () => {
		await frontMatterSet(ctx, 'about.html', { description: 'desc' }, true);
		const got = await frontMatterGet(ctx, 'about.html');
		expect(got.frontMatter).toEqual({ title: 'Test Page', description: 'desc' });
	});

	test('frontMatterSet keeps the quotes and dates written in the file', async () => {
		const file = path.join(docRoot, 'about.html');
		const original = await fs.readFile(file, 'utf8');
		await fs.writeFile(
			file,
			original.replace("title: 'Test Page'\n", "title: 'Test Page'\ndate: 2026-01-15\n"),
		);

		await frontMatterSet(ctx, 'about.html', { description: '2026-02-01' }, true);

		expect(await fs.readFile(file, 'utf8')).toMatch(
			/^---\ntitle: 'Test Page'\ndate: 2026-01-15\ndescription: 2026-02-01\n---\n/,
		);
	});

	test('frontMatterSet replaces entirely when merge=false', async () => {
		await frontMatterSet(ctx, 'about.html', { description: 'desc' }, false);
		const got = await frontMatterGet(ctx, 'about.html');
		expect(got.frontMatter).toEqual({ description: 'desc' });
	});

	test('frontMatterSet rejects an array patch — bin.ts gate is not the only line of defense', async () => {
		// MCP / programmatic callers bypass bin.ts. The handler itself must
		// refuse arrays, otherwise the merge would silently write numeric-
		// index keys ('0', '1', ...) into Front Matter.
		await expect(
			frontMatterSet(
				ctx,
				'about.html',
				['a', 'b'] as unknown as Record<string, unknown>,
				true,
			),
		).rejects.toThrow(/array/i);
		// File must be untouched on rejection.
		const got = await frontMatterGet(ctx, 'about.html');
		expect(got.frontMatter).toEqual({ title: 'Test Page' });
	});

	describe('JavaScript Front Matter (---js) is never executed', () => {
		const probe = globalThis as { bgeCliProbe?: boolean };

		afterEach(() => {
			delete probe.bgeCliProbe;
		});

		test('pageGet rejects a page whose Front Matter is JavaScript', async () => {
			await fs.writeFile(
				path.join(docRoot, 'js.html'),
				'---js\n{ title: (globalThis.bgeCliProbe = true, "A") }\n---\n<p>body</p>\n',
				'utf8',
			);

			await expect(pageGet(ctx, 'js.html')).rejects.toThrow(
				expect.objectContaining({ name: 'JavaScriptFrontMatterError' }),
			);
			expect(probe.bgeCliProbe).toBeUndefined();
		});

		test('frontMatterSet rejects JavaScript Front Matter following a YAML one, and leaves the file as is', async () => {
			const source =
				'---\ntitle: A\n---\n---js\n{ title: (globalThis.bgeCliProbe = true, "B") }\n---\n<p>body</p>\n';
			await fs.writeFile(path.join(docRoot, 'js.html'), source, 'utf8');

			await expect(
				frontMatterSet(ctx, 'js.html', { description: 'desc' }, true),
			).rejects.toThrow(expect.objectContaining({ name: 'JavaScriptFrontMatterError' }));
			expect(probe.bgeCliProbe).toBeUndefined();
			expect(await fs.readFile(path.join(docRoot, 'js.html'), 'utf8')).toBe(source);
		});
	});
});

describe('block handlers', () => {
	test('readBlocks rejects a non-existent page with ENOENT and does NOT create it', async () => {
		// A read must tell "empty page" from "no such page", and must not leave
		// a stray file under documentRoot (loadContent would create one).
		await expect(readBlocks(ctx, 'no-such-page.html')).rejects.toMatchObject({
			code: 'ENOENT',
		});
		await expect(
			fs.access(path.join(docRoot, 'no-such-page.html')),
		).rejects.toMatchObject({
			code: 'ENOENT',
		});
	});

	test('readBlocks returns metadata + parsed item data per block', async () => {
		const result = await readBlocks(ctx, 'about.html');
		expect(result).toHaveLength(2);
		expect(result[0]!.data.name).toBe('h2');
		expect(result[0]!.data.items[0]![0]).toMatchObject({
			name: 'title-h2',
			data: { titleH2: '最初の見出し' },
		});
		expect(result[1]!.data.name).toBe('wysiwyg');
	});

	test('blockGet returns a single block by index target', async () => {
		const result = await blockGet(ctx, 'about.html', { index: 1 });
		expect(result.block.data.name).toBe('wysiwyg');
	});

	test('blockGet resolves an id target to the block carrying that id', async () => {
		const ensured = await blockEnsureId(ctx, 'about.html', { index: 1 });
		const result = await blockGet(ctx, 'about.html', { id: ensured.id });
		expect(result.block.data.name).toBe('wysiwyg');
	});

	test('blockGet throws when neither index nor id is given', async () => {
		await expect(blockGet(ctx, 'about.html', {})).rejects.toThrow(/index.*id/);
	});

	test('blockGet throws when an id target matches no block', async () => {
		await expect(blockGet(ctx, 'about.html', { id: 'bge-nope' })).rejects.toThrow(
			/No block with id/,
		);
	});

	test('blockInsert at index 0 prepends a block', async () => {
		await blockInsert(ctx, 'about.html', 0, {
			catalog: 'h2',
			items: [[{ name: 'title-h2', data: { titleH2: '挿入見出し' } }]],
		});
		const result = await readBlocks(ctx, 'about.html');
		expect(result).toHaveLength(3);
		expect(result[0]!.data.items[0]![0]).toMatchObject({
			data: { titleH2: '挿入見出し' },
		});
	});

	test('blockInsert at a large index appends a block', async () => {
		await blockInsert(ctx, 'about.html', 999, {
			catalog: 'h2',
			items: [[{ name: 'title-h2', data: { titleH2: '末尾見出し' } }]],
		});
		const result = await readBlocks(ctx, 'about.html');
		expect(result.at(-1)!.data.items[0]![0]).toMatchObject({
			data: { titleH2: '末尾見出し' },
		});
	});

	test('blockReplace substitutes the targeted block (index target)', async () => {
		await blockReplace(
			ctx,
			'about.html',
			{ index: 0 },
			{
				catalog: 'h2',
				items: [[{ name: 'title-h2', data: { titleH2: '差し替え見出し' } }]],
			},
		);
		const result = await readBlocks(ctx, 'about.html');
		expect(result).toHaveLength(2);
		expect(result[0]!.data.items[0]![0]).toMatchObject({
			data: { titleH2: '差し替え見出し' },
		});
	});

	test('blockReplace substitutes the targeted block (id target)', async () => {
		const ensured = await blockEnsureId(ctx, 'about.html', { index: 0 });
		await blockReplace(
			ctx,
			'about.html',
			{ id: ensured.id },
			{
				catalog: 'h2',
				items: [[{ name: 'title-h2', data: { titleH2: 'idで差し替え' } }]],
			},
		);
		const result = await readBlocks(ctx, 'about.html');
		expect(result[0]!.data.items[0]![0]).toMatchObject({
			data: { titleH2: 'idで差し替え' },
		});
	});

	test('blockDelete removes the targeted block', async () => {
		await blockDelete(ctx, 'about.html', { index: 0 });
		const result = await readBlocks(ctx, 'about.html');
		expect(result).toHaveLength(1);
		expect(result[0]!.data.name).toBe('wysiwyg');
	});

	test('blockMove reorders blocks', async () => {
		await blockMove(ctx, 'about.html', { index: 0 }, 1);
		const result = await readBlocks(ctx, 'about.html');
		expect(result.map((b) => b.data.name)).toEqual(['wysiwyg', 'h2']);
	});

	test('blockDuplicate inserts a copy right after the original, without its id', async () => {
		await blockEnsureId(ctx, 'about.html', { index: 0 });
		await blockDuplicate(ctx, 'about.html', { index: 0 });
		const result = await readBlocks(ctx, 'about.html');
		expect(result).toHaveLength(3);
		expect(result[0]!.data.name).toBe('h2');
		expect(result[1]!.data.name).toBe('h2');
		expect(result[1]!.data.id).toBeFalsy();
	});

	test('blockEnsureId assigns a bge-<n> id to an id-less block', async () => {
		const result = await blockEnsureId(ctx, 'about.html', { index: 0 });
		expect(result.created).toBe(true);
		expect(result.id).toMatch(/^bge-\d+$/);
		const blocks = await readBlocks(ctx, 'about.html');
		// blocks[].data.id has the `bge-` prefix stripped (BlockData's own
		// convention) — result.id is the full DOM id agents address blocks by.
		expect(result.id).toBe('bge-1');
		expect(blocks[0]!.data.id).toBe('1');
	});

	test('blockEnsureId is idempotent — a second call returns the same id and does not reassign', async () => {
		const first = await blockEnsureId(ctx, 'about.html', { index: 0 });
		const second = await blockEnsureId(ctx, 'about.html', { index: 0 });
		expect(second.created).toBe(false);
		expect(second.id).toBe(first.id);
	});

	test('blockEnsureId picks a fresh id that does not collide with an existing one', async () => {
		await blockEnsureId(ctx, 'about.html', { index: 0 }); // -> bge-1
		const second = await blockEnsureId(ctx, 'about.html', { index: 1 });
		expect(second.id).not.toBe('bge-1');
	});

	test('itemUpdate merges new data into the targeted item, preserving other fields', async () => {
		await itemUpdate(ctx, 'about.html', { index: 1 }, 0, { wysiwyg: '<p>更新後</p>' });
		const result = await readBlocks(ctx, 'about.html');
		expect(result[1]!.data.items[0]![0]).toMatchObject({
			name: 'wysiwyg',
			data: { wysiwyg: '<p>更新後</p>' },
		});
	});

	describe('image item: an empty media of the second image', () => {
		// An empty `media` matches every viewport, so the second image would be
		// shown on a wide screen too. The editor fills it in on save; an agent's
		// block_insert / item_update must get the same result.
		const imageBlockSpec = (data: Record<string, unknown>) => ({
			name: 'image',
			containerProps: { type: 'grid' as const, columns: 1 },
			items: [[{ name: 'image', data }]],
		});
		const onePicture = {
			path: ['/img/pc.png'],
			width: [400],
			height: [300],
			alt: ['説明'],
			loading: ['eager'],
		};
		const secondImage = {
			path: ['/img/pc.png', '/img/sp.png'],
			width: [400, 300],
			height: [300, 200],
		};

		test('blockInsert fills the empty media with the default media query', async () => {
			await blockInsert(
				ctx,
				'about.html',
				0,
				imageBlockSpec({ ...onePicture, ...secondImage, media: ['', ''] }),
			);

			const saved = await fs.readFile(path.join(docRoot, 'about.html'), 'utf8');
			expect(saved).toContain('media="(max-width: 767px)"');
		});

		test('itemUpdate fills it when a second image is added to an existing item', async () => {
			await blockInsert(ctx, 'about.html', 0, imageBlockSpec(onePicture));

			await itemUpdate(ctx, 'about.html', { index: 0 }, 0, secondImage);

			const saved = await fs.readFile(path.join(docRoot, 'about.html'), 'utf8');
			expect(saved).toContain('media="(max-width: 767px)"');
		});

		test('itemUpdate fills it with the first entry of config.mediaQueries', async () => {
			ctx = {
				...ctx,
				config: makeConfig(docRoot, assetsRoot, { mediaQueries: ['(max-width: 599px)'] }),
			};
			await blockInsert(ctx, 'about.html', 0, imageBlockSpec(onePicture));

			await itemUpdate(ctx, 'about.html', { index: 0 }, 0, secondImage);

			const saved = await fs.readFile(path.join(docRoot, 'about.html'), 'utf8');
			expect(saved).toContain('media="(max-width: 599px)"');
		});
	});

	test('itemUpdate throws when itemIndex is out of range', async () => {
		await expect(itemUpdate(ctx, 'about.html', { index: 0 }, 5, {})).rejects.toThrow(
			/Item index 5 out of range/,
		);
	});

	test('a NaN block index (what `Number(undefined)` from a missing CLI argument yields) is rejected as out of range instead of silently resolving to nothing', async () => {
		// `NaN < 0` and `NaN >= length` are both false, so a plain bounds check
		// let NaN through and callers got `block: undefined` with exit 0.
		await expect(
			itemUpdate(ctx, 'about.html', { index: Number('abc') }, 0, {}),
		).rejects.toThrow(/Block index NaN out of range/);
		await expect(itemUpdate(ctx, 'about.html', { index: 1.5 }, 0, {})).rejects.toThrow(
			/Block index 1.5 out of range/,
		);
	});

	test('itemUpdate itemIndex stays aligned with page_blocks/parseHTMLToBlockData item counting, even past an item with no data-bgi wrapper', async () => {
		// Regression: getItemWrapperElements used to filter out items lacking a
		// [data-bgi] wrapper, knocking its itemIndex out of sync with the count
		// core's parseHTMLToBlockData reports for the same block (which
		// page_blocks / block_get expose). A page_blocks-derived itemIndex of 1 must not
		// silently land on the wrapper-less item 0's slot.
		const mixedPage = `<div class="content">
			<div data-bge-name="mixed" data-bge-container="grid:1">
				<div data-bge-container-frame>
					<div data-bge-group>
						<div data-bge-item>raw content, no data-bgi wrapper here</div>
						<div data-bge-item>
							<div data-bgi="wysiwyg" data-bgi-ver="0.0.0"><div data-bge="wysiwyg"><p>本文2</p></div></div>
						</div>
					</div>
				</div>
			</div>
		</div>`;
		await fs.writeFile(path.join(docRoot, 'mixed.html'), mixedPage, 'utf8');

		// itemIndex 1 is the real (wrapped) item — must succeed and update it.
		await itemUpdate(ctx, 'mixed.html', { index: 0 }, 1, { wysiwyg: '<p>更新済み</p>' });
		const blocks = await readBlocks(ctx, 'mixed.html');
		expect(blocks[0]!.data.items[0]![1]).toMatchObject({
			name: 'wysiwyg',
			data: { wysiwyg: '<p>更新済み</p>' },
		});

		// itemIndex 0 is in range but has no data-bgi wrapper — must reject
		// clearly, not silently write into item 1's slot.
		await expect(itemUpdate(ctx, 'mixed.html', { index: 0 }, 0, {})).rejects.toThrow(
			/no data-bgi wrapper/,
		);
	});
});

describe('a write that leaves a link or a slide without a name is refused', () => {
	// The editor's "OK" refuses these (`toItemData`); an agent's write skips it,
	// so the handlers refuse them instead, with the same reason.
	const imageBlockSpec = (data: Record<string, unknown>) => ({
		name: 'image',
		containerProps: { type: 'grid' as const, columns: 1 },
		items: [[{ name: 'image', data }]],
	});
	const carouselBlockSpec = (data: Record<string, unknown>) => ({
		name: 'carousel',
		containerProps: { type: 'grid' as const, columns: 1 },
		items: [[{ name: 'carousel', data }]],
	});
	const named = {
		path: ['/img/a.png'],
		width: [400],
		height: [300],
		alt: ['説明'],
		loading: ['eager'],
	};
	const ALT_EMPTY = /代替テキスト\(alt\)が空です/;

	/**
	 * The page file as it is on disk.
	 */
	async function pageOnDisk() {
		return await fs.readFile(path.join(docRoot, 'about.html'), 'utf8');
	}

	test('itemUpdate refuses to turn an image into a link with an empty alt, and leaves the file as it was', async () => {
		await blockInsert(ctx, 'about.html', 0, imageBlockSpec(named));
		const before = await pageOnDisk();

		await expect(
			itemUpdate(ctx, 'about.html', { index: 0 }, 0, {
				node: 'a',
				href: 'https://example.com/',
				alt: [''],
			}),
		).rejects.toThrow(ALT_EMPTY);

		expect(await pageOnDisk()).toBe(before);
		const blocks = await readBlocks(ctx, 'about.html');
		expect(blocks[0]!.data.items[0]![0]).toMatchObject({
			name: 'image',
			data: { alt: ['説明'] },
		});
	});

	test('itemUpdate refuses it in a dry run too, as it would when it writes', async () => {
		await blockInsert(ctx, 'about.html', 0, imageBlockSpec(named));

		await expect(
			itemUpdate(
				ctx,
				'about.html',
				{ index: 0 },
				0,
				{ node: 'a', href: 'https://example.com/', alt: [''] },
				{ dryRun: true },
			),
		).rejects.toThrow(ALT_EMPTY);
	});

	test('itemUpdate writes a link when the alt is given', async () => {
		await blockInsert(ctx, 'about.html', 0, imageBlockSpec(named));

		await itemUpdate(ctx, 'about.html', { index: 0 }, 0, {
			node: 'a',
			href: 'https://example.com/',
		});

		const saved = await pageOnDisk();
		expect(saved).toContain('<a ');
		expect(saved).toContain('href="https://example.com/"');
		expect(saved).not.toContain('command=');
	});

	test('itemUpdate refuses a change of an unrelated key when the merged item would still have no name (the whole updated item is checked)', async () => {
		const unnamedLinkPage = `<div class="content">
			<div data-bge-name="image" data-bge-container="grid:1">
				<div data-bge-container-frame><div data-bge-group><div data-bge-item>
					<div data-bgi="image" data-bgi-ver="0.0.0">${itemImport(items['image']!.template, {
						...named,
						alt: [''],
						node: 'a',
						href: 'https://example.com/',
					})}</div>
				</div></div></div>
			</div>
		</div>`;
		await fs.writeFile(path.join(docRoot, 'legacy.html'), unnamedLinkPage, 'utf8');

		await expect(
			itemUpdate(ctx, 'legacy.html', { index: 0 }, 0, { width: [300] }),
		).rejects.toThrow(ALT_EMPTY);
		// Giving it a name is how such an item is repaired
		await itemUpdate(ctx, 'legacy.html', { index: 0 }, 0, { alt: ['詳細'] });
		expect(await fs.readFile(path.join(docRoot, 'legacy.html'), 'utf8')).toContain(
			'alt="詳細"',
		);
	});

	test('blockInsert and pageCreate refuse a carousel whose second slide has neither a caption nor an alt', async () => {
		const unnamedSlide = {
			path: [['/img/a.png'], ['/img/b.png']],
			alt: [['桜'], ['']],
			width: [[400], [400]],
			height: [[300], [300]],
			caption: ['', ''],
		};

		await expect(
			blockInsert(ctx, 'about.html', 0, carouselBlockSpec(unnamedSlide)),
		).rejects.toThrow(/スライド2: キャプションも代替テキスト\(alt\)も空です/);
		await expect(
			pageCreate(ctx, 'created-carousel.html', {
				blocks: [carouselBlockSpec(unnamedSlide)],
			}),
		).rejects.toThrow(/スライド2/);
		await expect(
			fs.access(path.join(docRoot, 'created-carousel.html')),
		).rejects.toThrow();
	});

	test('pageCreate says which of its blocks was refused', async () => {
		await expect(
			pageCreate(ctx, 'which.html', {
				blocks: [
					imageBlockSpec(named),
					imageBlockSpec({
						...named,
						alt: [''],
						node: 'a',
						href: 'https://example.com/',
					}),
				],
			}),
		).rejects.toThrow(/^blocks\[1\]: Nothing was written\. item index 0 \("image"\)/);
	});

	test('pageCreate reports an existing page before it looks at the blocks', async () => {
		await expect(
			pageCreate(ctx, 'about.html', {
				blocks: [
					imageBlockSpec({
						...named,
						alt: [''],
						node: 'a',
						href: 'https://example.com/',
					}),
				],
			}),
		).rejects.toBeInstanceOf(PageAlreadyExistsError);
	});

	test('blockInsert refuses a link image with an empty alt and writes nothing', async () => {
		const before = await pageOnDisk();

		await expect(
			blockInsert(
				ctx,
				'about.html',
				0,
				imageBlockSpec({
					...named,
					alt: [''],
					node: 'a',
					href: 'https://example.com/',
				}),
			),
		).rejects.toThrow(ALT_EMPTY);

		expect(await pageOnDisk()).toBe(before);
	});

	test('blockReplace refuses a popup image with an empty alt', async () => {
		await expect(
			blockReplace(
				ctx,
				'about.html',
				{ index: 0 },
				imageBlockSpec({ ...named, alt: [''], node: 'button', command: 'show-modal' }),
			),
		).rejects.toThrow(ALT_EMPTY);
	});

	test('blockInsert accepts a decorative image (no link) with an empty alt', async () => {
		await blockInsert(ctx, 'about.html', 0, imageBlockSpec({ ...named, alt: [''] }));

		expect(await readBlocks(ctx, 'about.html')).toHaveLength(3);
	});

	test('itemUpdate refuses a carousel slide that has neither a caption nor an alt, naming the slide', async () => {
		await blockInsert(ctx, 'about.html', 0, carouselBlockSpec({}));

		await expect(
			itemUpdate(ctx, 'about.html', { index: 0 }, 0, {
				path: ['/img/a.png', '/img/b.png'],
			}),
		).rejects.toThrow(/スライド2: キャプションも代替テキスト\(alt\)も空です/);
	});

	test('blockInsert accepts the default carousel (its sample slide has an alt)', async () => {
		await blockInsert(ctx, 'about.html', 0, { catalog: 'carousel' });

		expect(await readBlocks(ctx, 'about.html')).toHaveLength(3);
	});

	test('blockInsert records the first carousel pattern of the project config', async () => {
		ctx = {
			...ctx,
			config: makeConfig(docRoot, assetsRoot, {
				itemOptions: {
					carousel: {
						patterns: [{ name: 'cards', label: 'Cards', module: () => () => {} }],
					},
				},
			}),
		};

		await blockInsert(ctx, 'about.html', 0, { catalog: 'carousel' });

		const saved = await fs.readFile(path.join(docRoot, 'about.html'), 'utf8');
		expect(saved).toContain('data-bge-pattern="cards"');
	});

	test('pageCreate refuses a block that has an unnamed link, and does not create the page', async () => {
		await expect(
			pageCreate(ctx, 'created.html', {
				blocks: [
					imageBlockSpec({
						...named,
						alt: [''],
						node: 'a',
						href: 'https://example.com/',
					}),
				],
			}),
		).rejects.toThrow(ALT_EMPTY);

		await expect(fs.access(path.join(docRoot, 'created.html'))).rejects.toThrow();
	});
});

describe('mutation dry-run', () => {
	test('blockInsert dry-run returns previewContent without writing to disk', async () => {
		const before = await fs.readFile(path.join(docRoot, 'about.html'), 'utf8');
		const result = await blockInsert(
			ctx,
			'about.html',
			0,
			{
				catalog: 'h2',
				items: [[{ name: 'title-h2', data: { titleH2: 'プレビュー' } }]],
			},
			{ dryRun: true },
		);
		expect(result.dryRun).toBe(true);
		expect((result as { previewContent?: string }).previewContent).toContain(
			'プレビュー',
		);
		// File on disk MUST be unchanged.
		const after = await fs.readFile(path.join(docRoot, 'about.html'), 'utf8');
		expect(after).toBe(before);
	});

	test('blockReplace dry-run preview shows the replacement but file is untouched', async () => {
		const before = await fs.readFile(path.join(docRoot, 'about.html'), 'utf8');
		const result = await blockReplace(
			ctx,
			'about.html',
			{ index: 0 },
			{
				catalog: 'h2',
				items: [[{ name: 'title-h2', data: { titleH2: 'preview-replace' } }]],
			},
			{ dryRun: true },
		);
		expect(result.dryRun).toBe(true);
		expect((result as { previewContent?: string }).previewContent).toContain(
			'preview-replace',
		);
		const after = await fs.readFile(path.join(docRoot, 'about.html'), 'utf8');
		expect(after).toBe(before);
	});

	test('blockDelete dry-run preview omits the targeted block but file is untouched', async () => {
		const before = await fs.readFile(path.join(docRoot, 'about.html'), 'utf8');
		const result = await blockDelete(ctx, 'about.html', { index: 0 }, { dryRun: true });
		expect(result.dryRun).toBe(true);
		// No `deleted` field on the result — the previous `deleted: !dryRun`
		// shape lied about a successful preview.
		expect((result as { deleted?: boolean }).deleted).toBeUndefined();
		expect((result as { previewContent?: string }).previewContent).not.toContain(
			'最初の見出し',
		);
		const after = await fs.readFile(path.join(docRoot, 'about.html'), 'utf8');
		expect(after).toBe(before);
	});

	test('blockMove dry-run preview reorders but file is untouched', async () => {
		const before = await fs.readFile(path.join(docRoot, 'about.html'), 'utf8');
		const result = await blockMove(ctx, 'about.html', { index: 0 }, 1, { dryRun: true });
		expect(result.dryRun).toBe(true);
		// No `moved` field — symmetric to blockDelete's removal of `deleted`.
		expect((result as { moved?: boolean }).moved).toBeUndefined();
		const after = await fs.readFile(path.join(docRoot, 'about.html'), 'utf8');
		expect(after).toBe(before);
	});

	test('dry-run on a non-existent page throws (must not create the file as a side effect)', async () => {
		const newPath = path.join(docRoot, 'never-existed.html');
		await expect(
			blockInsert(
				ctx,
				'never-existed.html',
				0,
				{ catalog: 'h2', items: [[{ name: 'title-h2', data: { titleH2: 'x' } }]] },
				{ dryRun: true },
			),
		).rejects.toThrow(/non-existent page/);
		await expect(fs.access(newPath)).rejects.toThrow();
	});

	test('dry-run defaults to false so existing callers keep writing', async () => {
		const result = await blockInsert(ctx, 'about.html', 0, {
			catalog: 'h2',
			items: [[{ name: 'title-h2', data: { titleH2: '実書き込み' } }]],
		});
		expect(result.dryRun).toBe(false);
		// previewContent is not included on the success path.
		expect((result as { previewContent?: string }).previewContent).toBeUndefined();
		// Verify the file was actually written.
		const after = await fs.readFile(path.join(docRoot, 'about.html'), 'utf8');
		expect(after).toContain('実書き込み');
	});
});

describe('style options handler', () => {
	/**
	 * Write `css` as the project's only stylesheet and return a context whose
	 * `config.stylesheets` points at it.
	 * @param css - Project stylesheet contents
	 */
	async function ctxWithProjectCss(css: string): Promise<CliContext> {
		await fs.writeFile(path.join(assetsRoot, 'project.css'), css, 'utf8');
		return {
			...ctx,
			config: makeConfig(docRoot, assetsRoot, { stylesheets: ['/project.css'] }),
		};
	}

	test('styleOptionsList lists the axes general.css declares without project stylesheets', async () => {
		const result = await styleOptionsList(ctx);
		expect(result.axes).toEqual({
			'max-width': ['full', 'large', 'normal', 'small'],
			margin: ['large', 'none', 'normal', 'small'],
			'bg-color': ['blue', 'gray', 'red', 'transparent', 'white'],
			'padding-block': ['large', 'medium', 'none', 'small'],
			'padding-inline': ['default-gutter', 'large', 'medium', 'none', 'small'],
			'column-gap': ['large', 'none', 'normal', 'small'],
			'row-gap': ['large', 'none', 'normal', 'small'],
			'_grid_subgrid-gap': ['large', 'none', 'normal', 'small'],
		});
	});

	test('styleOptionsList adds the variants a project stylesheet declares on [data-bge-container]', async () => {
		const result = await styleOptionsList(
			await ctxWithProjectCss(`
				[data-bge-container] {
					--bge-options-margin--x-large: 12rem;
					--bge-options-shadow--soft: 0 1px 2px #0003;
				}
			`),
		);
		expect(result.axes.margin).toEqual(['large', 'none', 'normal', 'small', 'x-large']);
		expect(result.axes.shadow).toEqual(['soft']);
	});

	test('styleOptionsList drops a built-in variant the project stylesheet hides with an empty value', async () => {
		const result = await styleOptionsList(
			await ctxWithProjectCss(`
				[data-bge-container] {
					--bge-options-margin--none: ;
					--bge-options-margin--large:
						;
				}
			`),
		);
		expect(result.axes.margin).toEqual(['normal', 'small']);
	});

	test('styleOptionsList drops an axis whose every variant is hidden', async () => {
		const result = await styleOptionsList(
			await ctxWithProjectCss(`
				[data-bge-container] {
					--bge-options-_grid_subgrid-gap--normal: ;
					--bge-options-_grid_subgrid-gap--none: ;
					--bge-options-_grid_subgrid-gap--small: ;
					--bge-options-_grid_subgrid-gap--large: ;
				}
			`),
		);
		expect(result.axes).not.toHaveProperty('_grid_subgrid-gap');
	});

	test('styleOptionsList ignores declarations the editor does not read', async () => {
		const result = await styleOptionsList(
			await ctxWithProjectCss(`
				:root {
					--bge-options-root-only--a: 1px;
				}
				.section [data-bge-container] {
					--bge-options-compound--a: 1px;
				}
				@media (width >= 1px) {
					[data-bge-container] {
						--bge-options-media--a: 1px;
					}
				}
				[data-bge-container] {
					--bge-options-foo--bar--baz: 1px;
				}
			`),
		);
		expect(result.axes).not.toHaveProperty('root-only');
		expect(result.axes).not.toHaveProperty('compound');
		expect(result.axes).not.toHaveProperty('media');
		expect(result.axes).not.toHaveProperty('foo');
	});

	test('styleOptionsList lists names with non-ASCII characters and digits', async () => {
		const result = await styleOptionsList(
			await ctxWithProjectCss(`
				[data-bge-container] {
					--bge-options-見出し--大: 2rem;
					--bge-options-h2-size--3x: 3rem;
				}
			`),
		);
		expect(result.axes['見出し']).toEqual(['大']);
		expect(result.axes['h2-size']).toEqual(['3x']);
	});

	test('styleOptionsList returns container-type axes only for the matching containerType', async () => {
		const result = await styleOptionsList(
			await ctxWithProjectCss(`
				[data-bge-container] {
					--bge-options-_inline_align--top: start;
				}
			`),
			'inline',
		);
		expect(result.axes['_inline_align']).toEqual(['top']);
		expect(result.axes).not.toHaveProperty('_grid_subgrid-gap');
		expect(result.axes.margin).toEqual(['large', 'none', 'normal', 'small']);
	});
});
