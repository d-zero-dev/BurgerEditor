import type { ParsedFrontMatter } from './types.js';
import type {
	DocumentDirective,
	Document as YamlDocument,
	Node as YamlNode,
} from 'js-yaml';

import {
	CORE_SCHEMA,
	DEFAULT_SCALAR_STYLE_RULES,
	DUMP_SCHEMA,
	NOT_RESOLVED,
	SCALAR_STYLE,
	Schema,
	binaryTag,
	defineMappingTag,
	defineScalarTag,
	dump,
	eventsToAst,
	load,
	loadAll,
	mergeTag,
	omapTag,
	pairsTag,
	parseEvents,
	strTag,
	timestampTag,
} from 'js-yaml';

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
 * Front Matter の開始と終了の区切り。終了の区切りは行頭にあるものだけを数える
 */
const OPEN = '---';
const CLOSE = '\n---';

/**
 * ファイルから切り出した Front Matter
 */
interface FrontMatterBlock {
	/** 開始の区切りの後に書かれた言語名（`---yaml` の `yaml`）。無ければ空文字 */
	readonly language: string;
	/** 区切りの間の文字列（言語名の行の改行から、終了の区切りの直前まで） */
	readonly matter: string;
	/** 終了の区切りの行の後の本文 */
	readonly content: string;
}

/**
 * ファイルの先頭の Front Matter を切り出す。先頭が `---` でなければ（`----` も）`null`。
 * 終了の区切りが無ければ、残りすべてを Front Matter とし、本文は空にする。
 *
 * 区切りの扱いは gray-matter 4（`index.js` の `parseMatter`）に合わせている。gray-matter を
 * 使わないのは、YAML の読み書きを js-yaml 5 で行うので、gray-matter が読み込む js-yaml 3 と
 * 処理系が 2 つになり、既定で `---js` を `eval` するエンジンも抱えることになるため
 * @param text - BOM を除いたファイルの内容
 */
function splitFrontMatter(text: string): FrontMatterBlock | null {
	if (!text.startsWith(OPEN) || text.charAt(OPEN.length) === '-') {
		return null;
	}
	const rest = text.slice(OPEN.length);
	const lineEnd = rest.search(/\r?\n/);
	const language = lineEnd === -1 ? rest : rest.slice(0, lineEnd);
	const block = rest.slice(language.length);
	const closeIndex = block.indexOf(CLOSE);
	if (closeIndex === -1) {
		return { language: language.trim(), matter: block, content: '' };
	}
	let content = block.slice(closeIndex + CLOSE.length);
	if (content.startsWith('\r')) {
		content = content.slice(1);
	}
	if (content.startsWith('\n')) {
		content = content.slice(1);
	}
	return { language: language.trim(), matter: block.slice(0, closeIndex), content };
}

/**
 * 切り出した Front Matter を、言語名に従って読む。
 *
 * - 言語名なし、`yaml`・`yml`（大文字小文字を問わない）: YAML（{@link parseYaml}）
 * - `json`（大文字小文字を問わない）: JSON
 * - `js`・`javascript`（大文字小文字を問わない）: {@link JavaScriptFrontMatterError} を投げる。
 *   Front Matter は、CMS の利用者や AI エージェントが編集した HTML ファイルから読むので、
 *   実行するとファイルを読むだけで任意のコードが動く。ほかの読めない Front Matter のように
 *   Front Matter が無いものとして扱うと、JavaScript がページ本文になり、保存で本文に
 *   書き込まれるので、エラーにする
 * - そのほかの言語名: 読めない Front Matter としてエラーにする
 *
 * コメントの行（`# ...`）と空白しか無い Front Matter は、空のデータにする
 * @param block - 切り出した Front Matter
 */
function parseBlock(block: FrontMatterBlock): Record<string, unknown> {
	const language = block.language.toLowerCase();
	if (language === 'js' || language === 'javascript') {
		throw new JavaScriptFrontMatterError();
	}
	if (block.matter.replaceAll(/^\s*#[^\n]+/gm, '').trim() === '') {
		return {};
	}
	if (language === '' || language === 'yaml' || language === 'yml') {
		return parseYaml(block.matter);
	}
	if (language === 'json') {
		return asMapping(JSON.parse(block.matter));
	}
	throw new Error(`Front Matter in "${block.language}" is not supported`);
}

/**
 * Front Matter として読んだ値を、データ（マッピング）として返す。空は空のデータにする。
 * マッピングでない値（配列やスカラー）はエラーにして、読めない Front Matter として扱わせる。
 * 空のデータにすると、保存で Front Matter が消える
 * @param data - 読んだ値
 */
function asMapping(data: unknown): Record<string, unknown> {
	if (data === null || data === undefined) {
		return {};
	}
	if (typeof data !== 'object' || Array.isArray(data)) {
		throw new TypeError('Front Matter must be a mapping');
	}
	return data as Record<string, unknown>;
}

/**
 * 書き出す本文の先頭にある Front Matter のデータ。読めなければ `null` にして、本文の一部として
 * 残す（{@link parseFrontMatter} が読めない Front Matter を本文として返すのと同じ）。
 * JavaScript の Front Matter はエラーにする
 * @param block - 本文の先頭から切り出した Front Matter
 */
function readLeadingData(block: FrontMatterBlock): Record<string, unknown> | null {
	try {
		return parseBlock(block);
	} catch (error) {
		if (error instanceof JavaScriptFrontMatterError) {
			throw error;
		}
		return null;
	}
}

/**
 * 先頭の BOM を除く
 * @param text - ファイルの内容
 */
function stripBom(text: string): string {
	return text.startsWith('\uFEFF') ? text.slice(1) : text;
}

/**
 * 明示タグ `!!timestamp` の値を、`Date` にせず書かれた文字列のまま返すタグ。
 * タグの無い日付（`date: 2026-01-15`）は、YAML 1.2 では文字列なので、このタグを
 * 通らない
 */
const timestampAsStringTag = defineScalarTag(timestampTag.tagName, {
	resolve: (source, isExplicit, tagName) =>
		timestampTag.resolve(source, isExplicit, tagName) === NOT_RESOLVED
			? NOT_RESOLVED
			: source,
	identify: () => false,
});

/**
 * 明示タグ `!!binary` の値を、`Uint8Array` にせず書かれた Base64 の文字列のまま返すタグ
 * （Base64 として読めなければ、読めない Front Matter になる）。Front Matter のデータは
 * JSON を通してエディタに渡るので、`Uint8Array` はバイトの番号付きのオブジェクトになって
 * 元に戻らない。書き出しでは {@link inheritQuotes} が元のタグを付け直す
 */
const binaryAsStringTag = defineScalarTag(binaryTag.tagName, {
	resolve: (source, isExplicit, tagName) =>
		binaryTag.resolve(source, isExplicit, tagName) === NOT_RESOLVED
			? NOT_RESOLVED
			: source,
	identify: () => false,
});

/**
 * 明示タグ `!!set` の値を、`Set` ではなく `{ キー: null }` のオブジェクトで返すタグ。
 * Front Matter のデータは JSON を通してエディタに渡るので、`Set` は空のオブジェクトになって
 * 中身が消える
 */
const setAsObjectTag = defineMappingTag<Record<string, null>>('tag:yaml.org,2002:set', {
	create: () => ({}),
	addPair: (carrier, key, value) => {
		if (value !== null) {
			return 'a !!set value must be null';
		}
		if (typeof key === 'object' && key !== null) {
			return 'a !!set key must be a scalar';
		}
		// `__proto__` も自身のプロパティにする（代入だとプロトタイプが変わってキーが消える）
		Object.defineProperty(carrier, String(key), {
			value: null,
			enumerable: true,
			writable: true,
			configurable: true,
		});
		return '';
	},
	has: (carrier, key) => Object.hasOwn(carrier, String(key)),
	keys: (result) => Object.keys(result),
	get: (result, key) => result[String(key)],
	identify: () => false,
});

/**
 * Front Matter を読む YAML のスキーマ。
 *
 * YAML 1.2 の Core Schema に、マージキー（`<<`）と、YAML 1.1 の明示タグ
 * （`!!timestamp`・`!!binary`・`!!set`・`!!omap`・`!!pairs`）を足したもの。
 * `!!timestamp` と `!!binary` は書かれた文字列のまま読む。
 * YAML 1.1 のスキーマ（js-yaml 3 の既定）は、引用符の無い `2026-01-15` を
 * `Date` にし、書き戻すと `2026-01-15T00:00:00.000Z` か引用符付きの `'2026-01-15'` に
 * なって、保存のたびにファイルの型が変わる。YAML 1.2 は日付を型として持たないので、
 * 日付と日時は書かれた文字列のまま読める
 */
const READ_SCHEMA = CORE_SCHEMA.withTags(
	mergeTag,
	timestampAsStringTag,
	binaryAsStringTag,
	setAsObjectTag,
	omapTag,
	pairsTag,
);

/**
 * Front Matter を書く YAML のスキーマ。
 *
 * js-yaml の書き出し用のスキーマ（YAML 1.1 の型をすべて持つ）から timestamp を除いたもの。
 * 書き出しは、このスキーマで別の型に読まれる文字列に引用符を付けるので、`yes`・`12:30`・
 * `0o12`・`1e3` のように YAML 1.1 か 1.2 で別の型になる文字列は引用符付きになり、
 * timestamp を除いたぶん、日付と日時の文字列だけが引用符なしになる
 */
const WRITE_SCHEMA = new Schema(
	DUMP_SCHEMA.tags.filter((tag) => tag.tagName !== timestampTag.tagName),
);

/**
 * Front Matter の YAML を読む（{@link asMapping}）
 * @param source - Front Matter の YAML
 */
function parseYaml(source: string): Record<string, unknown> {
	if (loadAll(source, { schema: READ_SCHEMA }).length === 0) {
		// コメントだけの Front Matter。`load` は文書の無い入力を読めない
		return {};
	}
	return asMapping(load(source, { schema: READ_SCHEMA }));
}

/**
 * Front Matter のデータを YAML にする。元の YAML があれば、同じ場所で同じ値の文字列は
 * 元の引用符の有無と種類で書く（{@link inheritQuotes}）
 * @param data - Front Matter のデータ
 * @param original - 元の Front Matter の YAML
 */
function stringifyYaml(data: object, original: string | undefined): string {
	const originalRoot = original === undefined ? null : readYamlRoot(original);
	const keepPlain = new WeakSet<object>();
	return dump(datesToStrings(data), {
		schema: WRITE_SCHEMA,
		transform: (documents) => {
			inheritQuotes(documents[0]?.contents ?? null, originalRoot, keepPlain);
		},
		scalarStyleRules: [
			...Object.values(DEFAULT_SCALAR_STYLE_RULES),
			(layout) => {
				if (keepPlain.has(layout.node)) {
					layout.style = SCALAR_STYLE.PLAIN;
				}
			},
		],
	});
}

/**
 * データの中の `Date` を ISO 形式の日時の文字列にする（入れ子と配列の中も）。
 * 書き出しのスキーマは timestamp を持たないので、`Date` のままでは書けない
 * @param value - Front Matter の値
 */
function datesToStrings(value: unknown): unknown {
	if (value instanceof Date) {
		return value.toISOString();
	}
	if (Array.isArray(value)) {
		return value.map((item) => datesToStrings(item));
	}
	if (typeof value === 'object' && value !== null && isPlainObject(value)) {
		return Object.fromEntries(
			Object.entries(value).map(([key, item]) => [key, datesToStrings(item)]),
		);
	}
	return value;
}

/**
 * 普通のオブジェクト（プロトタイプが `Object.prototype` か `null`）か。js-yaml がマッピングとして
 * 書くものと同じ
 * @param value - オブジェクト
 */
function isPlainObject(value: object): boolean {
	const prototype: unknown = Object.getPrototypeOf(value);
	return prototype === Object.prototype || prototype === null;
}

/**
 * YAML を構文木として読み、最初の文書のルートを返す。読めなければ `null`
 * @param source - YAML
 */
function readYamlRoot(source: string): YamlNode | null {
	try {
		const documents: YamlDocument[] = eventsToAst(parseEvents(source, {}), {
			source,
			schema: READ_SCHEMA,
		});
		const document = documents[0];
		if (document?.contents) {
			normalizeTags(document.contents, document.directives);
		}
		return document?.contents ?? null;
	} catch {
		return null;
	}
}

/**
 * 構文木の明示タグの綴りを、YAML の標準のタグなら `!!name` に揃える。`%TAG` で定義した
 * ハンドル（`!e!binary`）と、`!<tag:yaml.org,2002:binary>` の綴りも、書き出しで付け直す
 * タグを同じ方法で見分けられるようにするため
 * @param node - 構文木のノード
 * @param directives - 文書のディレクティブ
 */
function normalizeTags(node: YamlNode, directives: readonly DocumentDirective[]): void {
	if (node.kind === 'alias') {
		return;
	}
	if (node.tagged) {
		const tag = resolveTag(node.tag, directives);
		if (tag.startsWith(YAML_TAG_PREFIX)) {
			node.tag = `!!${tag.slice(YAML_TAG_PREFIX.length)}`;
		}
	}
	if (node.kind === 'mapping') {
		for (const item of node.items) {
			normalizeTags(item.key, directives);
			normalizeTags(item.value, directives);
		}
	} else if (node.kind === 'sequence') {
		for (const item of node.items) {
			normalizeTags(item, directives);
		}
	}
}

/**
 * YAML の標準のタグの接頭辞
 */
const YAML_TAG_PREFIX = 'tag:yaml.org,2002:';

/**
 * 明示タグの綴りを、タグの名前にする（YAML 1.2 の 6.8.2 節、6.9.1 節）
 * @param spelling - 明示タグの綴り（`!<uri>`・`!!suffix`・`!handle!suffix`・`!suffix`）
 * @param directives - 文書のディレクティブ
 */
function resolveTag(spelling: string, directives: readonly DocumentDirective[]): string {
	const verbatim = /^!<(.*)>$/.exec(spelling);
	if (verbatim) {
		return verbatim[1] ?? spelling;
	}
	const shorthand = /^(!(?:[\w-]*!)?)(.*)$/.exec(spelling);
	if (!shorthand) {
		return spelling;
	}
	const handle = shorthand[1] ?? '!';
	const defined = directives.find(
		(directive) => directive.kind === 'tag' && directive.handle === handle,
	);
	const prefix =
		defined?.kind === 'tag' ? defined.prefix : handle === '!!' ? YAML_TAG_PREFIX : handle;
	return prefix + (shorthand[2] ?? '');
}

/**
 * 書き出す構文木のスカラーに、元の構文木で同じ場所にある同じ値のスカラーの
 * 書き方を引き継ぐ。触っていない Front Matter を、書かれたとおりに書き戻すため。
 *
 * - 元が明示タグの無いスカラーなら、元の書き方（引用符の有無と種類、`012` や `True` の
 *   綴り）で書く。書き出しのスキーマは YAML 1.1 で別の型になる文字列に引用符を付けるが、
 *   元のファイルで引用符なしだった `draft: yes` は、YAML 1.1 で読むツールには `true` に
 *   見えていたので、引用符を付けるとそのツールにとっての値が変わる。逆に、元で
 *   引用符付きだった `id: '2026-01-15'` は、引用符を外すと YAML 1.1 で日付に変わる
 * - 元が `!!timestamp` か `!!binary` なら、同じタグで書く（{@link isWrittenBackTag}）
 * - 元がほかの明示タグ付き（`id: !!str 2026-01-15`）の文字列なら、引用符を付ける。
 *   タグは書き出さないので、引用符なしでは書いた人の指定が失われる
 *
 * キーも、元のキーの書き方で書く。場所は、マッピングのキーと、シーケンスの位置で対応させる。値を変えたスカラー、
 * 新しいスカラー、マージキーで取り込んだ値（元の構文木のその場所に無い）は、
 * 書き出しのスキーマが選ぶ書き方になる
 * @param node - 書き出す構文木のノード
 * @param original - 元の構文木の、同じ場所のノード
 * @param keepPlain - 引用符なしで書くスカラー。書き出しのスタイルの規則が読む
 */
function inheritQuotes(
	node: YamlNode | null,
	original: YamlNode | null,
	keepPlain: WeakSet<object>,
): void {
	if (node === null || original === null) {
		return;
	}
	if (node.kind !== 'alias' && original.kind !== 'alias' && original.tagged) {
		inheritCollectionTag(node, original);
	}
	if (node.kind === 'mapping' && original.kind === 'mapping') {
		sortLikeOriginal(node, original);
		for (const item of node.items) {
			if (item.key.kind !== 'scalar') {
				continue;
			}
			const key = item.key.value;
			const originalItem = original.items.find(
				(candidate) => candidate.key.kind === 'scalar' && keyOf(candidate.key) === key,
			);
			if (originalItem?.key.kind === 'scalar' && !originalItem.key.tagged) {
				inheritScalar(item.key, originalItem.key, keepPlain);
			}
			inheritQuotes(item.value, originalItem?.value ?? null, keepPlain);
		}
		return;
	}
	if (node.kind === 'sequence' && original.kind === 'sequence') {
		for (const [index, item] of node.items.entries()) {
			inheritQuotes(item, original.items[index] ?? null, keepPlain);
		}
		return;
	}
	if (node.kind !== 'scalar' || original.kind !== 'scalar') {
		return;
	}
	if (original.tagged) {
		if (node.tag !== strTag.tagName || node.value !== original.value) {
			return;
		}
		if (isWrittenBackTag(original.tag)) {
			node.tag = original.tag;
			node.tagged = true;
		} else {
			node.style = SCALAR_STYLE.SINGLE_QUOTED;
		}
		return;
	}
	const isString = node.tag === strTag.tagName;
	if (
		isString !== (original.tag === strTag.tagName) ||
		(isString ? node.value !== original.value : !sameScalar(node.value, original.value))
	) {
		return;
	}
	inheritScalar(node, original, keepPlain);
}

/**
 * 書き出すスカラーに、元のスカラー（明示タグなし、同じ値）の綴りと書き方を写す
 * @param node - 書き出す構文木のスカラー
 * @param original - 元の構文木のスカラー
 * @param keepPlain - 引用符なしで書くスカラー
 */
function inheritScalar(
	node: Extract<YamlNode, { kind: 'scalar' }>,
	original: Extract<YamlNode, { kind: 'scalar' }>,
	keepPlain: WeakSet<object>,
): void {
	node.tag = original.tag;
	node.value = original.value;
	node.style = original.style;
	if (original.style === SCALAR_STYLE.PLAIN && !original.value.includes('\n')) {
		// 書き出しのスキーマは、YAML 1.1 で別の型になる文字列（yes）の引用符なしを許さない。
		// 元のファイルの同じ場所に同じ綴りで引用符なしで書かれていたので、引用符なしでも書ける。
		// 改行を含む値は除く。複数行の引用符なしのキー（`? a\n\n  b`）は、書き出すと壊れる
		keepPlain.add(node);
	}
}

/**
 * 元が `!!set`・`!!omap`・`!!pairs` のコレクションなら、書き出すコレクションに同じタグを付ける。
 * 読み込みではただのオブジェクトと配列にしているので、タグが無いと YAML 1.1 で読むツールには
 * 別の型に見える。書き出すコレクションがそのタグの形（`!!set` は値がすべて null のマッピング、
 * `!!omap` と `!!pairs` は 1 組のマッピングのシーケンス）のときだけ付ける。形が崩れていると、
 * タグを付けた YAML は読めなくなる
 * @param node - 書き出す構文木のコレクション
 * @param original - 元の構文木の、同じ場所の明示タグ付きのノード
 */
function inheritCollectionTag(
	node: Exclude<YamlNode, { kind: 'alias' }>,
	original: Exclude<YamlNode, { kind: 'alias' }>,
): void {
	const tagName = COLLECTION_TAGS.find((name) => isTagSpelling(original.tag, name));
	if (tagName === undefined) {
		return;
	}
	if (tagName === pairsTag.tagName && node.kind === 'sequence') {
		pairsToMappings(node);
	}
	const fits =
		tagName === setAsObjectTag.tagName
			? node.kind === 'mapping' &&
				node.items.every(
					(item) => item.value.kind === 'scalar' && item.value.tag === NULL_TAG,
				)
			: node.kind === 'sequence' &&
				node.items.every((item) => item.kind === 'mapping' && item.items.length === 1);
	if (fits) {
		node.tag = original.tag;
		node.tagged = true;
	}
}

/**
 * `!!pairs` を読んだ値（`[キー, 値]` の配列の並び）の構文木を、`!!pairs` の書き方
 * （1 組のマッピングの並び）に組み直す。`[キー, 値]` の形でない要素はそのまま残すので、
 * {@link inheritCollectionTag} はタグを付けない
 * @param node - 書き出す構文木のシーケンス
 */
function pairsToMappings(node: Extract<YamlNode, { kind: 'sequence' }>): void {
	node.items = node.items.map((item) => {
		const [key, value] = item.kind === 'sequence' ? item.items : [];
		if (
			item.kind !== 'sequence' ||
			item.items.length !== 2 ||
			key?.kind !== 'scalar' ||
			!value
		) {
			return item;
		}
		return {
			kind: 'mapping',
			style: item.style,
			tag: MAP_TAG,
			tagged: false,
			items: [{ key, value }],
		};
	});
}

/**
 * マッピングのタグ
 */
const MAP_TAG = 'tag:yaml.org,2002:map';

/**
 * 読み込みでただのオブジェクトと配列にし、書き出しで付け直すコレクションのタグ
 */
const COLLECTION_TAGS = [setAsObjectTag.tagName, omapTag.tagName, pairsTag.tagName];

/**
 * null のタグ
 */
const NULL_TAG = 'tag:yaml.org,2002:null';

/**
 * マッピングの項目を、元のマッピングのキーの順に並べる。元に無いキーは、その後ろに
 * データの順で並べる。JavaScript のオブジェクトは整数のキー（`2024`）を先頭に並べるので、
 * データの順のままでは、触っていない Front Matter のキーの順が変わる
 * @param node - 書き出す構文木のマッピング
 * @param original - 元の構文木のマッピング
 */
function sortLikeOriginal(
	node: Extract<YamlNode, { kind: 'mapping' }>,
	original: Extract<YamlNode, { kind: 'mapping' }>,
): void {
	const order = new Map<string, number>();
	for (const [index, item] of original.items.entries()) {
		if (item.key.kind === 'scalar' && !order.has(keyOf(item.key))) {
			order.set(keyOf(item.key), index);
		}
	}
	const rank = (item: (typeof node.items)[number]) =>
		(item.key.kind === 'scalar' ? order.get(item.key.value) : undefined) ?? order.size;
	node.items = node.items
		.map((item, index) => ({ item, index }))
		.toSorted((a, b) => rank(a.item) - rank(b.item) || a.index - b.index)
		.map(({ item }) => item);
}

/**
 * 元の構文木のキーが、読み込みでなるデータのキー。js-yaml はキーを文字列にするので、
 * `012:` は `'12'`、`true:` は `'true'`、`description:` のような空のキーは `'null'` になる
 * @param key - 元の構文木のキー
 */
function keyOf(key: Extract<YamlNode, { kind: 'scalar' }>): string {
	if (key.tagged || key.tag === strTag.tagName) {
		return key.value;
	}
	try {
		return String(readScalar(key.value));
	} catch {
		return key.value;
	}
}

/**
 * 2 つのスカラーの書き方が、読み込みのスキーマで同じ値になるか（`012` と `12`、`1e3` と `1000`）
 * @param a - スカラーの書き方
 * @param b - スカラーの書き方
 */
function sameScalar(a: string, b: string): boolean {
	if (a === b) {
		return true;
	}
	try {
		return Object.is(readScalar(a), readScalar(b));
	} catch {
		return false;
	}
}

/**
 * 明示タグの無いスカラーの書き方を、読み込みのスキーマで読む。空の書き方（`description:`）は
 * null（`load` は空の入力を読めない）
 * @param source - スカラーの書き方
 */
function readScalar(source: string): unknown {
	return source === '' ? null : load(source, { schema: READ_SCHEMA });
}

/**
 * 書き出しで付け直すスカラーの明示タグか。`!!timestamp` と `!!binary` は、読み込みで書かれた
 * 文字列にしているので、タグが無いとただの文字列になる
 * @param tag - 明示タグの付いたノードの `tag`
 */
function isWrittenBackTag(tag: string): boolean {
	return [binaryTag.tagName, timestampTag.tagName].some((name) =>
		isTagSpelling(tag, name),
	);
}

/**
 * 構文木のタグ（{@link normalizeTags} で揃えたもの）が、その標準のタグか
 * @param tag - 明示タグの付いたノードの `tag`
 * @param tagName - `tag:yaml.org,2002:` で始まるタグの名前
 */
function isTagSpelling(tag: string, tagName: string): boolean {
	return tag === `!!${tagName.slice(YAML_TAG_PREFIX.length)}`;
}

/**
 * Separate Front Matter from HTML file content.
 * Must be executed before DOM parsing.
 *
 * The YAML is read as YAML 1.2. Dates and date-times stay the strings
 * written in the file (`date: 2026-01-15` gives `'2026-01-15'`, not a
 * `Date`), so that {@link stringifyWithFrontMatter} writes them back
 * unchanged. Merge keys (`<<`) are expanded, and the YAML 1.1 explicit
 * tags are read: `!!timestamp` and `!!binary` as the strings written,
 * `!!set` as an object whose values are `null`, `!!omap` as an array of
 * single-pair objects and `!!pairs` as an array of `[key, value]` arrays.
 * {@link stringifyWithFrontMatter} writes these tags back.
 *
 * JavaScript Front Matter (`---js`) is never executed: it throws an
 * error. Other Front Matter that can't be read (including one that is a
 * list or a scalar, not a mapping) is treated as no Front Matter, and the
 * whole input is returned as `content`. A Front Matter of comments only
 * gives empty data.
 * @param fileContent HTML file content
 * @throws {JavaScriptFrontMatterError} When the Front Matter is JavaScript (`---js`)
 * @example
 * ```ts
 * const parsed = parseFrontMatter('---\ntitle: Page\ndate: 2026-01-15\n---\n<p>Body</p>');
 * parsed.data; // => { title: 'Page', date: '2026-01-15' }
 * parsed.content; // => '<p>Body</p>'
 * ```
 */
export function parseFrontMatter(fileContent: string): ParsedFrontMatter {
	const text = stripBom(fileContent);
	const block = splitFrontMatter(text);
	if (block === null) {
		return {
			data: {},
			content: text,
			originalFrontMatter: undefined,
			hasFrontMatter: false,
		};
	}
	let data: Record<string, unknown>;
	try {
		data = parseBlock(block);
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

	const hasFrontMatter = Object.keys(data).length > 0 || block.matter !== '';

	return {
		data,
		content: block.content,
		originalFrontMatter: hasFrontMatter ? block.matter : undefined,
		hasFrontMatter,
	};
}

/**
 * Combine HTML content with Front Matter.
 * Must be executed after HTML stringification.
 *
 * Dates and date-times are written without quotes (`date: 2026-01-15`),
 * and a `Date` as its ISO string. Any other string that YAML 1.1 or 1.2
 * would read as another type (`yes`, `12:30`, `0o12`) is quoted.
 *
 * A key or a scalar value that has the same value at the same place in
 * `originalFrontMatter` is written as it is spelled there: its quotes, or
 * no quotes (`draft: yes`), its spelling (`012`, `True`, an empty value)
 * and its `!!timestamp` / `!!binary` tag. `!!set`, `!!omap` and `!!pairs`
 * collections keep their tag. Not kept: comments, flow style
 * (`tags: [a, b]` is written as a block list), anchors and aliases (merge
 * keys are written expanded) and other explicit tags (the value is quoted).
 * Keys are written in their order in `originalFrontMatter`, new keys after
 * them.
 *
 * When `htmlContent` itself starts with Front Matter, its data is merged
 * under `frontMatterData` and the rest of `htmlContent` is the body. A
 * leading Front Matter that can't be read stays in the body, as
 * {@link parseFrontMatter} returns it.
 * @param htmlContent HTML string
 * @param frontMatterData Front Matter data
 * @param originalFrontMatter The YAML of the Front Matter as it is in the file, whose spelling is kept
 * @throws {JavaScriptFrontMatterError} When `htmlContent` starts with JavaScript Front Matter
 * (`---js`). It is not executed
 * @throws {Error} When the data can't be written as YAML (a function, for example),
 * instead of dropping the Front Matter
 * @throws {RangeError} When the data has an invalid `Date`
 * @example
 * ```ts
 * stringifyWithFrontMatter('<p>Body</p>', { title: 'Page', id: '2026-01-15' }, "id: '2026-01-15'");
 * // => "---\ntitle: Page\nid: '2026-01-15'\n---\n<p>Body</p>\n"
 * ```
 */
export function stringifyWithFrontMatter(
	htmlContent: string,
	frontMatterData: Record<string, unknown>,
	originalFrontMatter?: string,
): string {
	if (!frontMatterData || Object.keys(frontMatterData).length === 0) {
		return htmlContent;
	}

	const text = stripBom(htmlContent);
	const leading = splitFrontMatter(text);
	const leadingData = leading === null ? null : readLeadingData(leading);
	const data =
		leadingData === null ? frontMatterData : { ...leadingData, ...frontMatterData };
	const content = leading === null || leadingData === null ? text : leading.content;
	const yaml = stringifyYaml(data, originalFrontMatter);
	return `${OPEN}\n${yaml}${OPEN}\n${content.endsWith('\n') ? content : `${content}\n`}`;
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
