import { afterEach, describe, expect, test } from 'vitest';

import { parseFrontMatter, stringifyWithFrontMatter } from './front-matter.js';

const probe = globalThis as { bgeFrontMatterProbe?: boolean };

afterEach(() => {
	delete probe.bgeFrontMatterProbe;
});

describe('parseFrontMatter: JavaScript の Front Matter は実行せず、エラーにする', () => {
	test.each(['js', 'javascript', 'JS'])('---%s', (language) => {
		const source = [
			`---${language}`,
			'{ title: (globalThis.bgeFrontMatterProbe = true, "A") }',
			'---',
			'<p>本文</p>',
		].join('\n');

		expect(() => parseFrontMatter(source)).toThrow(
			expect.objectContaining({ name: 'JavaScriptFrontMatterError' }),
		);
		expect(probe.bgeFrontMatterProbe).toBeUndefined();
	});
});

describe('stringifyWithFrontMatter: 本文の先頭の JavaScript の Front Matter は実行せず、エラーにする', () => {
	test.each(['js', 'javascript', 'JS'])('---%s', (language) => {
		const html = [
			`---${language}`,
			'{ title: (globalThis.bgeFrontMatterProbe = true, "A") }',
			'---',
			'<p>本文</p>',
		].join('\n');

		expect(() => stringifyWithFrontMatter(html, { title: 'B' })).toThrow(
			expect.objectContaining({ name: 'JavaScriptFrontMatterError' }),
		);
		expect(probe.bgeFrontMatterProbe).toBeUndefined();
	});
});

describe('parseFrontMatter: 読めない Front Matter は、Front Matter が無いものとして扱う', () => {
	test.each([
		['閉じていない配列の YAML', '---\ntitle: [A\n---\n<p>本文</p>'],
		['登録されていない言語（---coffee）', '---coffee\ntitle: "A"\n---\n<p>本文</p>'],
	])('%s', (_, source) => {
		const parsed = parseFrontMatter(source);

		expect(parsed.data).toEqual({});
		expect(parsed.hasFrontMatter).toBe(false);
		expect(parsed.content).toBe(source);
	});
});

describe('parseFrontMatter: YAML と JSON の Front Matter は読む', () => {
	test('YAML', () => {
		const parsed = parseFrontMatter('---\ntitle: A\n---\n<p>本文</p>');

		expect(parsed.data).toEqual({ title: 'A' });
		expect(parsed.content).toBe('<p>本文</p>');
		expect(parsed.hasFrontMatter).toBe(true);
	});

	test('言語名付きの YAML', () => {
		expect(parseFrontMatter('---yaml\ntitle: A\n---\n<p>本文</p>').data).toEqual({
			title: 'A',
		});
	});

	test('JSON', () => {
		expect(parseFrontMatter('---json\n{ "title": "A" }\n---\n<p>本文</p>').data).toEqual({
			title: 'A',
		});
	});

	test('Front Matter が無ければ空のデータ', () => {
		const parsed = parseFrontMatter('<p>本文</p>');

		expect(parsed.data).toEqual({});
		expect(parsed.hasFrontMatter).toBe(false);
	});
});
