import type { ParsedFrontMatter } from './types.js';

import matter from 'gray-matter';

/**
 * Thrown by {@link parseFrontMatter} and {@link stringifyWithFrontMatter}
 * when the Front Matter is JavaScript (`---js` / `---javascript`).
 * JavaScript Front Matter is never executed, because reading a file must
 * not run code written in it. Catch it to skip the file instead of
 * stopping the whole operation.
 * @example
 * ```ts
 * try {
 *   parseFrontMatter(source);
 * } catch (error) {
 *   if (error instanceof JavaScriptFrontMatterError) {
 *     // skip this file
 *   }
 * }
 * ```
 */
export class JavaScriptFrontMatterError extends Error {
	constructor() {
		super(
			'JavaScript Front Matter (---js / ---javascript) is not supported. Write the Front Matter in YAML.',
		);
		this.name = 'JavaScriptFrontMatterError';
	}
}

/**
 * JavaScript の Front Matter を読まずに拒む gray-matter のエンジン。
 *
 * gray-matter は既定で、`---js` / `---javascript` の Front Matter を `eval` で
 * 実行する。Front Matter は、CMS の利用者や AI エージェントが編集した HTML
 * ファイルから読むので、ファイルを読むだけで任意のコードが動くことになる。
 * gray-matter は言語名（`js`）で探してから、小文字にした別名（`javascript`）で
 * 探すので、両方を置き換える（gray-matter の `lib/engine.js`）。
 * `matter.stringify` も、渡した本文を `matter()` で読み直すので、書き出しにも渡す
 * （gray-matter の `index.js` の `matter.stringify`）。
 *
 * ほかの読めない Front Matter のように Front Matter が無いものとして扱うと、
 * JavaScript がページ本文になり、保存で本文に書き込まれる。それを避けるため、
 * 読み込みをエラーにする
 */
const REFUSE_JAVASCRIPT = {
	parse(): never {
		throw new JavaScriptFrontMatterError();
	},
};

/**
 * gray-matter に渡すオプション。JavaScript のエンジンを {@link REFUSE_JAVASCRIPT} に置き換える
 */
const MATTER_OPTIONS = {
	engines: { js: REFUSE_JAVASCRIPT, javascript: REFUSE_JAVASCRIPT },
};

/**
 * Separate Front Matter from HTML file content.
 * Must be executed before DOM parsing.
 *
 * JavaScript Front Matter (`---js`) is never executed: it throws an
 * error. Other Front Matter that can't be read is treated as no Front
 * Matter, and the whole input is returned as `content`.
 * @param fileContent HTML file content
 * @throws {JavaScriptFrontMatterError} When the Front Matter is JavaScript (`---js`)
 * @example
 * ```ts
 * const parsed = parseFrontMatter('---\ntitle: Page\n---\n<p>Body</p>');
 * parsed.data; // => { title: 'Page' }
 * parsed.content; // => '<p>Body</p>'
 * ```
 */
export function parseFrontMatter(fileContent: string): ParsedFrontMatter {
	try {
		const parsed = matter(fileContent, MATTER_OPTIONS);

		const hasFrontMatter =
			Object.keys(parsed.data).length > 0 ||
			Boolean(parsed.matter && parsed.matter !== '');

		return {
			data: parsed.data,
			content: parsed.content,
			originalFrontMatter: hasFrontMatter ? parsed.matter : undefined,
			hasFrontMatter,
		};
	} catch (error) {
		if (error instanceof JavaScriptFrontMatterError) {
			throw error;
		}
		return {
			data: {},
			content: fileContent,
			originalFrontMatter: undefined,
			hasFrontMatter: false,
		};
	}
}

/**
 * Combine HTML content with Front Matter.
 * Must be executed after HTML stringification.
 * @param htmlContent HTML string
 * @param frontMatterData Front Matter data
 * @param _originalFrontMatter Original Front Matter string (currently unused)
 * @throws {JavaScriptFrontMatterError} When `htmlContent` starts with JavaScript Front Matter
 * (`---js`), which gray-matter would otherwise execute while reading it back
 * @example
 * ```ts
 * stringifyWithFrontMatter('<p>Body</p>', { title: 'Page' });
 * // => '---\ntitle: Page\n---\n<p>Body</p>\n'
 * ```
 */
export function stringifyWithFrontMatter(
	htmlContent: string,
	frontMatterData: Record<string, unknown>,
	_originalFrontMatter?: string,
): string {
	if (!frontMatterData || Object.keys(frontMatterData).length === 0) {
		return htmlContent;
	}

	try {
		return matter.stringify(htmlContent, frontMatterData, MATTER_OPTIONS);
	} catch (error) {
		if (error instanceof JavaScriptFrontMatterError) {
			throw error;
		}
		return htmlContent;
	}
}

/**
 *
 * @param original Original Front Matter data
 * @param current Current Front Matter data
 */
export function isFrontMatterChanged(
	original: Record<string, unknown>,
	current: Record<string, unknown>,
): boolean {
	return JSON.stringify(original) !== JSON.stringify(current);
}
