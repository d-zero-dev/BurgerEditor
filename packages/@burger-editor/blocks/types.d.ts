import type {
	BlockCatalog,
	CarouselPatternConfig,
	CarouselProps,
	ItemSeed,
} from '@burger-editor/core';

declare const defaultCatalog: BlockCatalog;
declare const legacyCatalog: BlockCatalog;

/**
 * 標準アイテムの定義（`Editor` を含まない）。
 *
 * Node.js（`file-io` / `cli` / `mcp-server`）とユーザーの設定ファイルから
 * 読み込めるよう React に依存しない。エディタ UI（ブラウザ）に渡す、`Editor`
 * 付きの定義は `@burger-editor/blocks/editor` の `items` を使う。
 * @example
 * ```ts
 * import { items } from '@burger-editor/blocks';
 *
 * const names = Object.keys(items); // ['button', 'details', ...]
 * ```
 */
declare const items: Record<string, ItemSeed>;

declare const generalCSS: string;

/**
 * `itemOptions.carousel.patterns` を、エディタ・保存時の正規化・ローカルサーバーが
 * 共有する、JSON にできる形に解決した 1 件分。実装（`module`）は含まない。
 * @example
 * ```ts
 * const pattern: ResolvedCarouselPattern = {
 * 	name: 'native',
 * 	label: 'ブラウザ標準',
 * 	useProps: ['slidesPerView'],
 * };
 * ```
 */
interface ResolvedCarouselPattern {
	readonly name: string;
	readonly label: string;
	/** `pattern` は含まない（選択欄は常に表示し、常に保存する） */
	readonly useProps: readonly Exclude<keyof CarouselProps, 'pattern'>[];
}

/**
 * {@link resolveCarouselPatterns} の結果。
 * @example
 * ```ts
 * const { patterns, defaultPattern } = resolveCarouselPatterns();
 * ```
 */
interface ResolvedCarouselPatterns {
	readonly patterns: readonly ResolvedCarouselPattern[];
	/** 先頭のパターンの名前 */
	readonly defaultPattern: string;
}

/**
 * 実装のある組み込みのカルーセルのパターンを、エディタが出す順序で並べた表。
 * @example
 * ```ts
 * import { BUILT_IN_CAROUSEL_PATTERNS } from '@burger-editor/blocks';
 *
 * const names = BUILT_IN_CAROUSEL_PATTERNS.map((pattern) => pattern.name); // ['native']
 * ```
 */
declare const BUILT_IN_CAROUSEL_PATTERNS: readonly ResolvedCarouselPattern[];

/**
 * 使えない `itemOptions.carousel.patterns` で投げる。
 * @example
 * ```ts
 * import { CarouselPatternConfigError, resolveCarouselPatterns } from '@burger-editor/blocks';
 *
 * try {
 * 	resolveCarouselPatterns([]);
 * } catch (error) {
 * 	error instanceof CarouselPatternConfigError; // true
 * }
 * ```
 */
declare class CarouselPatternConfigError extends Error {
	override readonly name: 'CarouselPatternConfigError';
}

/**
 * `itemOptions.carousel.patterns` を解決する。省略すると組み込み、明示すると完全に
 * 置き換わり先頭が既定になる。DOM にも Node にも依存しない。
 * @param patterns - 書かれたままの `itemOptions.carousel.patterns`
 * @throws {CarouselPatternConfigError} 空配列、組み込みでない文字列、`name` / `label` の欠落、未知の `useProps`、名前の重複
 * @example
 * ```ts
 * import { resolveCarouselPatterns } from '@burger-editor/blocks';
 *
 * const { defaultPattern } = resolveCarouselPatterns([
 * 	{ name: 'cards', label: 'Cards', module: './cards.js' },
 * ]); // 'cards'
 * ```
 */
declare function resolveCarouselPatterns(
	patterns?: readonly CarouselPatternConfig[],
): ResolvedCarouselPatterns;
