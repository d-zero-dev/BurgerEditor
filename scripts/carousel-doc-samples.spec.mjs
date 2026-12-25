// The samples of the carousel documents are what a reader copies into a project,
// and the stories are where they are seen working. Both hold the same code, so a
// change to one of them only would leave a document with code nobody has run.

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (file) =>
	readFileSync(path.join(root, 'packages/@burger-editor', file), 'utf8');

const cssDocument = read('css/docs/carousel.md');
const patternsDocument = read('runtime/docs/carousel-patterns.md');
const stories = read('storybook/src/stories/carousel.stories.tsx');

/**
 * @param {string} markdown
 * @param {string} language - the info string of the fence
 * @returns {string[]} the code blocks of the language, without the fences
 */
function codeBlocks(markdown, language) {
	const fence = new RegExp(`^\`\`\`${language}\\n(.*?)^\`\`\`$`, 'gms');
	return [...markdown.matchAll(fence)].map(([, code]) => code.trim());
}

/**
 * @param {string} name - a constant of the stories that is a template literal
 * @returns {string} its text
 */
function storyStyles(name) {
	const found = stories.match(new RegExp(`^const ${name} = \`\\n(.*?)\`;$`, 'ms'));
	if (!found) {
		throw new Error(`carousel.stories.tsx has no template literal ${name}`);
	}
	return found[1].trim();
}

describe('the samples of the carousel documents are the code of the stories', () => {
	it.each(['RESPONSIVE_GAP_STYLES', 'OVERLAY_BUTTONS_STYLES'])(
		'css/docs/carousel.md has %s',
		(name) => {
			expect(codeBlocks(cssDocument, 'css')).toContain(storyStyles(name));
		},
	);

	it('runtime/docs/carousel-patterns.md has POSITION_STYLES', () => {
		expect(codeBlocks(patternsDocument, 'css')).toContain(storyStyles('POSITION_STYLES'));
	});

	it('runtime/docs/carousel-patterns.md has the pattern of carousel-position.ts', () => {
		const source = read('storybook/src/stories/carousel-position.ts');
		// The story has a JSDoc comment, and the document the path of the file
		const pattern = source.replace(/^\/\*\*.*?\*\/\n/ms, '').trim();
		const samples = codeBlocks(patternsDocument, 'ts').map((code) =>
			code.replace(/^\/\/ .*\n/, ''),
		);
		expect(samples).toContain(pattern);
	});
});
