import type { LoadContentResult } from '@burger-editor/core';

import fs from 'node:fs/promises';
import path from 'node:path';

import { NoEditableAreaError, updateHtmlContent } from '@burger-editor/core';
import { mkdtempDisposable } from '@d-zero/shared/mkdtemp-disposable';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';

import '../dom-shim.js';

import { FileNotFoundError, loadContent, saveContent } from './edit-content.js';

let tmp: { path: string } & AsyncDisposable;
let TEST_DIR: string;

beforeAll(async () => {
	tmp = await mkdtempDisposable(path.join(import.meta.dirname, '..', '..', 'test-temp-'));
	TEST_DIR = tmp.path;
});

afterAll(async () => {
	await tmp[Symbol.asyncDispose]();
});

describe('edit-content with Front Matter support', () => {
	describe('HTML Fragment handling', () => {
		test('should preserve HTML fragment format without adding html/body tags', async () => {
			// Fragment file with Front Matter
			const fragmentContent = `---
title: 'Test Page'
date: 2024-01-01
---
<div class="content">
	<h1>Original Content</h1>
	<p>This is a fragment</p>
</div>`;

			const filePath = path.join(TEST_DIR, 'fragment.html');
			await fs.writeFile(filePath, fragmentContent, 'utf8');

			// Load with editable area specified
			const result = await loadContent(filePath, '.content', '');

			expect(result).toBeTypeOf('object');
			expect(result).not.toBeInstanceOf(NoEditableAreaError);

			const loadResult = result as LoadContentResult;
			expect(loadResult.hasFrontMatter).toBe(true);
			expect(loadResult.frontMatter.title).toBe('Test Page');
			expect(loadResult.editableContent).toContain('Original Content');

			// Update content and save
			const newContent = '<h1>Updated Content</h1><p>This is updated</p>';
			await saveContent(filePath, newContent, '.content', loadResult.frontMatter);

			// Check saved content
			const savedContent = await fs.readFile(filePath, 'utf8');

			// Front Matter should be preserved as written, quotes and dates included
			expect(savedContent).toContain("title: 'Test Page'");
			expect(savedContent).toContain('date: 2024-01-01');

			// HTML fragment format should be preserved (no html/body tags added)
			expect(savedContent).toContain('<div class="content">');
			expect(savedContent).toContain('Updated Content');
			expect(savedContent).not.toContain('<html>');
			expect(savedContent).not.toContain('<body>');
			expect(savedContent).not.toContain('<!DOCTYPE');
		});

		test('should handle fragment without Front Matter', async () => {
			const fragmentContent = `<section class="main">
	<h1>Fragment without Front Matter</h1>
</section>`;

			const filePath = path.join(TEST_DIR, 'no-fm-fragment.html');
			await fs.writeFile(filePath, fragmentContent, 'utf8');

			const result = await loadContent(filePath, '.main', '');
			const loadResult = result as LoadContentResult;

			expect(loadResult.hasFrontMatter).toBe(false);
			expect(loadResult.frontMatter).toEqual({});

			// Update and save
			await saveContent(filePath, '<h1>Updated Fragment</h1>', '.main');

			const savedContent = await fs.readFile(filePath, 'utf8');
			expect(savedContent).toContain('<section class="main">');
			expect(savedContent).toContain('Updated Fragment');
			expect(savedContent).not.toContain('<html>');
			expect(savedContent).not.toContain('<body>');
		});
	});

	describe('Full HTML Document handling', () => {
		test('should preserve full HTML document structure', async () => {
			const fullDocContent = `---
title: 'Full Document'
---
<!DOCTYPE html>
<html>
	<head>
		<title>Test Page</title>
		<meta charset="UTF-8">
	</head>
	<body>
		<main class="content">
			<h1>Document Content</h1>
		</main>
	</body>
</html>`;

			const filePath = path.join(TEST_DIR, 'full-doc.html');
			await fs.writeFile(filePath, fullDocContent, 'utf8');

			const result = await loadContent(filePath, '.content', '');
			const loadResult = result as LoadContentResult;

			expect(loadResult.hasFrontMatter).toBe(true);
			expect(loadResult.frontMatter.title).toBe('Full Document');

			// Update and save
			await saveContent(
				filePath,
				'<h1>Updated Document Content</h1>',
				'.content',
				loadResult.frontMatter,
			);

			const savedContent = await fs.readFile(filePath, 'utf8');

			// Complete HTML document structure should be preserved
			expect(savedContent).toContain('<!DOCTYPE html>');
			expect(savedContent).toContain('<html>');
			expect(savedContent).toContain('<head>');
			expect(savedContent).toContain('<title>Test Page</title>');
			expect(savedContent).toContain('<body>');
			expect(savedContent).toContain('Updated Document Content');
			expect(savedContent).toContain("title: 'Full Document'");
		});
	});

	describe('editableArea null handling', () => {
		test('should return full content when editableArea is null', async () => {
			const content = `---
title: 'Null Area Test'
---
<div>Full content editing</div>`;

			const filePath = path.join(TEST_DIR, 'null-area.html');
			await fs.writeFile(filePath, content, 'utf8');

			// Load with editableArea as null
			const loadResult = await loadContent(filePath, null, '');

			if (loadResult instanceof NoEditableAreaError) {
				throw new TypeError('NoEditableAreaError should not be returned');
			}

			// Should return LoadContentResult type
			expect(loadResult).not.toBeInstanceOf(NoEditableAreaError);
			expect(loadResult.editableContent).toContain('<div>Full content editing</div>');
			expect(loadResult.editableContent).not.toContain("title: 'Null Area Test'"); // Front Matter should be removed
			expect(loadResult.hasFrontMatter).toBe(true);
			expect(loadResult.frontMatter.title).toBe('Null Area Test');

			// Update and save entire content
			const newFullContent = '<div>Updated full content</div>';
			await saveContent(filePath, newFullContent, null, loadResult.frontMatter);

			const savedContent = await fs.readFile(filePath, 'utf8');
			expect(savedContent).toContain('Updated full content');
		});
	});

	describe('Front Matter as written in the file', () => {
		const yaml =
			"title: 'Test Page'\ndate: 2024-01-01\nupdated: 2024-01-02T03:04:05+09:00\n";
		test('keeps quotes and dates when saving an editable area', async () => {
			const filePath = path.join(TEST_DIR, 'as-written-area.html');
			await fs.writeFile(
				filePath,
				`---\n${yaml}---\n<div class="content"><p>A</p></div>\n`,
			);
			const loaded = (await loadContent(filePath, '.content', '')) as LoadContentResult;

			expect(loaded.frontMatter).toEqual({
				title: 'Test Page',
				date: '2024-01-01',
				updated: '2024-01-02T03:04:05+09:00',
			});

			await saveContent(filePath, '<p>B</p>', '.content', loaded.frontMatter);

			const saved = await fs.readFile(filePath, 'utf8');
			expect(saved.slice(0, yaml.length + 8)).toBe(`---\n${yaml}---\n`);
		});

		test('keeps quotes and dates when saving the whole page', async () => {
			const filePath = path.join(TEST_DIR, 'as-written-whole.html');
			await fs.writeFile(filePath, `---\n${yaml}---\n<div>A</div>\n`);
			const loaded = (await loadContent(filePath, null, '')) as LoadContentResult;

			await saveContent(filePath, '<div>B</div>', null, loaded.frontMatter);

			const saved = await fs.readFile(filePath, 'utf8');
			expect(saved.slice(0, yaml.length + 8)).toBe(`---\n${yaml}---\n`);
		});

		test('writes the default style when the Front Matter on disk cannot be read', async () => {
			const filePath = path.join(TEST_DIR, 'as-written-unreadable.html');
			await fs.writeFile(filePath, "---\n- 'a'\n---\n<div>A</div>\n");

			await saveContent(filePath, '<div>B</div>', null, { title: 'Test Page' });

			expect(await fs.readFile(filePath, 'utf8')).toMatch(
				/^---\ntitle: Test Page\n---\n/,
			);
		});

		test('rethrows an error other than a missing file when reading the page on disk', async () => {
			const dirPath = path.join(TEST_DIR, 'as-written-directory.html');
			await fs.mkdir(dirPath);

			await expect(
				saveContent(dirPath, '<div>B</div>', null, { title: 'Test Page' }),
			).rejects.toMatchObject({ code: 'EISDIR' });
		});

		test('writes the default style for a page that does not exist yet', async () => {
			const filePath = path.join(TEST_DIR, 'as-written-new.html');

			await saveContent(filePath, '<div>B</div>', null, {
				title: 'Test Page',
				date: '2024-01-01',
			});

			expect(await fs.readFile(filePath, 'utf8')).toMatch(
				/^---\ntitle: Test Page\ndate: 2024-01-01\n---\n/,
			);
		});
	});

	describe('Error handling', () => {
		test('should return NoEditableAreaError when selector not found', async () => {
			const content = '<div class="other">Content</div>';
			const filePath = path.join(TEST_DIR, 'no-selector.html');
			await fs.writeFile(filePath, content, 'utf8');

			const result = await loadContent(filePath, '.nonexistent', '');

			expect(result).toBeInstanceOf(NoEditableAreaError);
			expect((result as NoEditableAreaError).selector).toBe('.nonexistent');
		});

		test('should create file when it does not exist', async () => {
			const nonExistentPath = path.join(TEST_DIR, 'new-file.html');

			const result = await loadContent(nonExistentPath, '.content', '');
			const loadResult = result as LoadContentResult;

			expect(loadResult.editableContent).toBe('');
			expect(loadResult.hasFrontMatter).toBe(false);

			// File should be created
			const exists = await fs
				.access(nonExistentPath)
				.then(() => true)
				.catch(() => false);
			expect(exists).toBe(true);
		});

		test('builds the content from newFileContent without writing when createMissingFile is false', async () => {
			const nonExistentPath = path.join(TEST_DIR, 'not-created.html');

			const result = await loadContent(
				nonExistentPath,
				'.content',
				'---\ntitle: New\n---\n<main class="content"><p>template</p></main>',
				{ createMissingFile: false },
			);
			const loadResult = result as LoadContentResult;

			expect(loadResult.editableContent).toBe('<p>template</p>');
			expect(loadResult.frontMatter).toEqual({ title: 'New' });
			await expect(fs.access(nonExistentPath)).rejects.toMatchObject({
				code: 'ENOENT',
			});
		});

		test('saveContent creates a missing file from newFileContent', async () => {
			const filePath = path.join(TEST_DIR, 'nested', 'created-on-save.html');

			await saveContent(filePath, '<p>saved</p>', '.content', undefined, {
				newFileContent: '<header>head</header><main class="content"></main>',
			});

			const savedContent = await fs.readFile(filePath, 'utf8');
			expect(savedContent).toBe(
				'<header>head</header>\n<main class="content"><p>saved</p></main>\n',
			);
		});

		test('saveContent throws NoEditableAreaError on a full HTML document when the selector misses', async () => {
			// Used to silently fall back to <body> and destroy header / nav /
			// scripts. updateFullDocument now mirrors updateFragment's
			// behaviour and throws.
			const fullDoc = `<!DOCTYPE html><html><body><main class="content">old</main></body></html>`;
			const filePath = path.join(TEST_DIR, 'misses-selector.html');
			await fs.writeFile(filePath, fullDoc, 'utf8');
			await expect(
				saveContent(filePath, '<p>x</p>', '.does-not-exist', {}),
			).rejects.toBeInstanceOf(NoEditableAreaError);
		});

		test('NoEditableAreaError carries candidate selectors lifted from near-root elements', async () => {
			// Helps recovery from typoed editableArea (e.g. `.contnet`
			// instead of `.content`) without grepping the file by hand.
			const fullDoc = `<!DOCTYPE html><html><body>
				<header id="site-header"></header>
				<main class="content"></main>
				<aside class="sidebar"></aside>
			</body></html>`;
			const filePath = path.join(TEST_DIR, 'candidate-selectors.html');
			await fs.writeFile(filePath, fullDoc, 'utf8');
			const error = await saveContent(filePath, '<p>x</p>', '.contnet', {}).catch(
				(error_: unknown) => error_,
			);
			expect(error).toBeInstanceOf(NoEditableAreaError);
			const candidates = (error as NoEditableAreaError).candidates;
			expect(candidates).toEqual(
				expect.arrayContaining(['#site-header', '.content', '.sidebar']),
			);
		});

		test('saveContent surfaces FileNotFoundError when the file is deleted between load and save', async () => {
			const filePath = path.join(TEST_DIR, 'transient.html');
			await fs.writeFile(filePath, `<main class="c">old</main>`, 'utf8');
			await fs.rm(filePath); // race: external deletion between load and save
			await expect(saveContent(filePath, '<p>x</p>', '.c', {})).rejects.toBeInstanceOf(
				FileNotFoundError,
			);
		});
	});

	describe('updateHtmlContent — DOCTYPE preservation', () => {
		// These pin the spec-compliant SYSTEM-keyword serialization fix in
		// core/document/html-detection.ts. Without them, dropping the SYSTEM
		// keyword (the bug) doesn't fail any test.

		test('preserves simple HTML5 DOCTYPE', () => {
			const input = `<!DOCTYPE html><html><body><main class="c">old</main></body></html>`;
			const out = updateHtmlContent(input, '.c', '<p>new</p>');
			expect(out).toContain('<!DOCTYPE html>');
		});

		test('preserves SYSTEM-only DOCTYPE with the SYSTEM keyword', () => {
			const input = `<!DOCTYPE html SYSTEM "about:legacy-compat"><html><body><main class="c">old</main></body></html>`;
			const out = updateHtmlContent(input, '.c', '<p>new</p>');
			expect(out).toContain('<!DOCTYPE html SYSTEM "about:legacy-compat">');
		});

		test('preserves PUBLIC + SYSTEM DOCTYPE without an extra SYSTEM keyword', () => {
			const input = `<!DOCTYPE html PUBLIC "-//W3C//DTD HTML 4.01//EN" "http://www.w3.org/TR/html4/strict.dtd"><html><body><main class="c">old</main></body></html>`;
			const out = updateHtmlContent(input, '.c', '<p>new</p>');
			expect(out).toContain(
				'<!DOCTYPE html PUBLIC "-//W3C//DTD HTML 4.01//EN" "http://www.w3.org/TR/html4/strict.dtd">',
			);
			// Defensive: PUBLIC must not be followed by SYSTEM (that's the
			// per-spec join — public implies system follows in the same form).
			expect(out).not.toMatch(/PUBLIC[^>]*SYSTEM/);
		});
	});
});

describe('saveContent returns what it wrote', () => {
	test.each([
		['an editable area', '.content', '<div class="content"><p>old</p></div>'],
		['the whole page', null, '<p>old</p>'],
	])('with %s', async (_name, editableArea, page) => {
		await using tmp = await mkdtempDisposable('bge-save-return-');
		const filePath = path.join(tmp.path, 'page.html');
		await fs.writeFile(filePath, page, 'utf8');

		const written = await saveContent(filePath, '<h1>new</h1>', editableArea, {
			title: 'Page',
		});

		await expect(fs.readFile(filePath, 'utf8')).resolves.toBe(written);
	});
});
