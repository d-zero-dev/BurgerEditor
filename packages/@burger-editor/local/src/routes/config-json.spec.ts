// `/config.json` is defined inline in `createApp()` (`../app.ts`), not in a file
// under `routes/`, so its test lives here.
import fs from 'node:fs/promises';
import path from 'node:path';

import { clearConfigCache, resolveConfig } from '@burger-editor/file-io';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';

import {
	createTestApp,
	makeTmpRoots,
	type TestApp,
	type TmpRoots,
} from '../__tests__/fixtures.js';
import { PAGE_HTML } from '../__tests__/protocol-fixtures.js';

let tmp: TmpRoots | undefined;
let t: TestApp | undefined;

beforeEach(async () => {
	// cosmiconfig memoizes lookups by directory
	clearConfigCache();
	tmp = await makeTmpRoots('bge-config-json-', { pages: { 'a.html': PAGE_HTML } });
});

afterEach(async () => {
	await t?.[Symbol.asyncDispose]();
	t = undefined;
	await tmp?.[Symbol.asyncDispose]();
});

/**
 * Write a project config file, resolve it the way the server does, and read the
 * `/config.json` the browser editor would get — the whole way from the file to
 * the response, so a key dropped in any step shows up.
 * @param extra - Extra source lines of the config object
 */
async function getConfigJson(extra = '') {
	await fs.writeFile(
		path.join(tmp!.path, 'burgereditor.config.mjs'),
		`export default {
	documentRoot: ${JSON.stringify(tmp!.documentRoot)},
	agent: { enabled: false },
	${extra}
};`,
		'utf8',
	);
	const { config } = await resolveConfig(tmp!.path);
	t = await createTestApp({ config, configDir: tmp!.path });
	const res = await t.app.request('/config.json', { headers: { host: 'localhost' } });
	return { status: res.status, body: (await res.json()) as Record<string, unknown> };
}

describe('GET /config.json', () => {
	// The browser editor builds its engine config from this response, and an
	// image item reads `mediaQueries` from it to choose and fill the media query
	// of a second image. If the key were dropped on the way, a project's setting
	// would silently fall back to the default in the editor only.
	test('carries mediaQueries from the project config file to the browser editor', async () => {
		const { status, body } = await getConfigJson(
			"mediaQueries: ['(max-width: 599px)', '(max-width: 1023px)'],",
		);

		expect(status).toBe(200);
		expect(body['mediaQueries']).toStrictEqual([
			'(max-width: 599px)',
			'(max-width: 1023px)',
		]);
	});

	test('omits mediaQueries when the project does not set it', async () => {
		const { status, body } = await getConfigJson();

		expect(status).toBe(200);
		expect(body).not.toHaveProperty('mediaQueries');
	});

	// The patterns of a carousel can name an implementation (a module path on the
	// server, or a function). The editor needs the name, the label and `useProps`
	// only, and a server path must not reach the browser.
	describe('itemOptions.carousel.patterns', () => {
		const PATTERNS = `itemOptions: {
		carousel: {
			patterns: [
				{ name: 'cards', label: 'Cards', module: './secret/cards.js', override: false, useProps: ['loop', 'pattern'] },
				{ name: 'fn', label: 'Fn', module: () => () => {} },
				'native',
			],
		},
	},`;

		test('leaves out the module and override of a pattern, whether a path or a function', async () => {
			const { status, body } = await getConfigJson(PATTERNS);

			expect(status).toBe(200);
			const patterns = (
				body['itemOptions'] as { carousel: { patterns: Record<string, unknown>[] } }
			).carousel.patterns;
			for (const pattern of patterns) {
				expect(Object.keys(pattern).toSorted()).toEqual(['label', 'name', 'useProps']);
			}
		});

		test('does not let a module path reach the browser anywhere in the response', async () => {
			const { body } = await getConfigJson(PATTERNS);

			expect(JSON.stringify(body)).not.toContain('secret');
		});

		test('sends a built-in name as its built-in pattern, and keeps the order', async () => {
			const { body } = await getConfigJson(PATTERNS);

			expect(
				(body['itemOptions'] as { carousel: { patterns: { name: string }[] } }).carousel
					.patterns,
			).toEqual([
				expect.objectContaining({ name: 'cards' }),
				expect.objectContaining({ name: 'fn' }),
				{ name: 'native', label: 'ブラウザ標準', useProps: ['slidesPerView'] },
			]);
		});

		test('sends useProps without pattern, and [] when a pattern omits it', async () => {
			const { body } = await getConfigJson(PATTERNS);

			expect(
				(
					body['itemOptions'] as { carousel: { patterns: { useProps: string[] }[] } }
				).carousel.patterns.map((pattern) => pattern.useProps),
			).toEqual([['loop'], [], ['slidesPerView']]);
		});

		// `createApp()` does not have to be given a config from `resolveConfig()`, which
		// is what rejects an unusable list at boot. It must not start and then fail on
		// every request for the editor's config.
		test('refuses to start with a patterns list the editor cannot use', async () => {
			await fs.writeFile(
				path.join(tmp!.path, 'burgereditor.config.mjs'),
				`export default { documentRoot: ${JSON.stringify(tmp!.documentRoot)}, agent: { enabled: false } };`,
				'utf8',
			);
			const { config } = await resolveConfig(tmp!.path);

			await expect(
				createTestApp({
					config: { ...config, itemOptions: { carousel: { patterns: [] } } },
					configDir: tmp!.path,
				}),
			).rejects.toThrow(/at least one pattern/);
		});
	});

	test('omits itemOptions when the project does not set it', async () => {
		const { body } = await getConfigJson();

		expect(body).not.toHaveProperty('itemOptions');
	});

	test('keeps itemOptions.carousel without patterns as it is, so the editor offers the built-in ones', async () => {
		const { body } = await getConfigJson('itemOptions: { carousel: {} },');

		expect(body['itemOptions']).toStrictEqual({ carousel: {} });
	});

	test('sends only the keys it lists under itemOptions.carousel', async () => {
		const { body } = await getConfigJson(
			"itemOptions: { carousel: { patterns: ['native'], hook: () => {}, path: './secret.js' } },",
		);

		expect(Object.keys((body['itemOptions'] as { carousel: object }).carousel)).toEqual([
			'patterns',
		]);
		expect(JSON.stringify(body)).not.toContain('secret');
	});

	test('keeps an itemOptions that has no carousel as it is', async () => {
		const { body } = await getConfigJson('itemOptions: {},');

		expect(body['itemOptions']).toStrictEqual({});
	});
});
