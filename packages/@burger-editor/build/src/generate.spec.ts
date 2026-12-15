import fs from 'node:fs/promises';
import path from 'node:path';

import { BUILT_IN_CAROUSEL_PATTERNS } from '@burger-editor/blocks';
import { describe, expect, test } from 'vitest';

import {
	BUILT_IN_PATTERN_MODULES,
	generateRuntimeEntry,
	resolveBuildImport,
	RuntimeEntryError,
} from './generate.js';

describe('the built-in patterns', () => {
	test('have a module for each built-in name of the editor, and only those', () => {
		expect(Object.keys(BUILT_IN_PATTERN_MODULES).toSorted()).toStrictEqual(
			BUILT_IN_CAROUSEL_PATTERNS.map((pattern) => pattern.name).toSorted(),
		);
	});

	test('are entries that @burger-editor/runtime exports', async () => {
		const manifestPath = new URL('../../runtime/package.json', import.meta.url);
		const manifest = JSON.parse(await fs.readFile(manifestPath, 'utf8')) as {
			exports: Record<string, unknown>;
		};

		for (const specifier of Object.values(BUILT_IN_PATTERN_MODULES)) {
			const subpath = `.${specifier.slice('@burger-editor/runtime'.length)}`;
			expect(manifest.exports, specifier).toHaveProperty([subpath]);
		}
	});
});

describe('generateRuntimeEntry', () => {
	test('imports every built-in pattern when the config has no patterns', () => {
		const { code, imports } = generateRuntimeEntry(undefined, '/project');

		expect(imports).toStrictEqual([
			{ specifier: '@burger-editor/runtime', from: 'build' },
			{ specifier: '@burger-editor/runtime/carousel/native', from: 'build' },
		]);
		expect(code).toContain(
			'import pattern0 from "@burger-editor/runtime/carousel/native";',
		);
		expect(code).toContain(
			'const patterns = [{ name: "native", label: "ブラウザ標準", module: pattern0 }];',
		);
	});

	test('imports only the patterns of the config, in its order', () => {
		const { imports } = generateRuntimeEntry(
			{
				carousel: {
					patterns: [
						{ name: 'cards', label: 'Cards', module: './patterns/cards.js' },
						'native',
					],
				},
			},
			'/project',
		);

		expect(imports.slice(1)).toStrictEqual([
			{ specifier: path.resolve('/project', './patterns/cards.js'), from: 'config' },
			{ specifier: '@burger-editor/runtime/carousel/native', from: 'build' },
		]);
	});

	test.each([
		['../shared/cards.js', path.resolve('/project', '../shared/cards.js')],
		['@acme/cards', '@acme/cards'],
		['/abs/cards.js', '/abs/cards.js'],
	])('writes the module %s as %s', (module, specifier) => {
		const { imports } = generateRuntimeEntry(
			{ carousel: { patterns: [{ name: 'cards', label: 'Cards', module }] } },
			'/project',
		);

		expect(imports[1]).toStrictEqual({ specifier, from: 'config' });
	});

	test('initializes the document at DOMContentLoaded while it is loading, and at once after', () => {
		const { code } = generateRuntimeEntry(undefined, '/project');

		expect(code).toContain("if (document.readyState === 'loading') {");
		expect(code).toContain(
			"document.addEventListener('DOMContentLoaded', start, { once: true });",
		);
		expect(code).toContain('initBurgerEditorRuntime({ carousel: { patterns } });');
	});

	test('replaces a built-in pattern with override: true', () => {
		const { imports } = generateRuntimeEntry(
			{
				carousel: {
					patterns: [
						{ name: 'native', label: 'Native', module: './polyfill.js', override: true },
					],
				},
			},
			'/project',
		);

		expect(imports[1]).toStrictEqual({
			specifier: path.resolve('/project', './polyfill.js'),
			from: 'config',
		});
	});

	test.each([
		[
			'a built-in name with a module and no override: true',
			{ name: 'native', label: 'Native', module: './polyfill.js' },
			'itemOptions.carousel.patterns[0]: "native" is a built-in pattern; set override: true to replace it with ./polyfill.js',
		],
		[
			'a function module',
			{ name: 'cards', label: 'Cards', module: () => () => {} },
			'itemOptions.carousel.patterns[0]: the module of "cards" is a function, which a build cannot import',
		],
		[
			'a name that is not built-in and has no module',
			{ name: 'cards', label: 'Cards' },
			'itemOptions.carousel.patterns[0]: "cards" is not a built-in pattern, so it needs a module',
		],
	])('rejects %s', (_, entry, message) => {
		expect(() =>
			generateRuntimeEntry({ carousel: { patterns: [entry] } }, '/project'),
		).toThrow(new RuntimeEntryError(message).message);
	});

	test('rejects a pattern list the editor rejects, with its message', () => {
		expect(() =>
			generateRuntimeEntry({ carousel: { patterns: [] } }, '/project'),
		).toThrow(RuntimeEntryError);
		expect(() =>
			generateRuntimeEntry({ carousel: { patterns: [] } }, '/project'),
		).toThrow('itemOptions.carousel.patterns must have at least one pattern');
	});
});

test('resolveBuildImport resolves the runtime the build package depends on', () => {
	expect(resolveBuildImport('@burger-editor/runtime/carousel/native')).toBe(
		new URL('../../runtime/dist/carousel/native.js', import.meta.url).href,
	);
});
