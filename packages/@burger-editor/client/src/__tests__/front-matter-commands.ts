import type { BrowserCommand } from 'vitest/node';

/**
 * Front Matter 付きの文書を `core` の `parseFrontMatter` で読み、データを JSON の
 * 文字列にして返す。local がページに埋め込む値（local の `App` コンポーネントが
 * Front Matter を `JSON.stringify` する）と同じ形を、ブラウザのテストで得るため。
 * gray-matter は `Buffer` を使うのでブラウザでは読めず、Node 側で実行する。
 *
 * `core` は Node の解決で読むので、ビルド済みの `dist` を使う。`core` を変えたら
 * 先に `yarn build` する。`core` は呼ばれたときに読み込む。設定の読み込みの時点では、
 * ビルド済みの `core` が無いことがあるため
 * @param _context - コマンドの実行コンテキスト（使わない）
 * @param source - Front Matter 付きの文書
 */
const parseFrontMatterAsJson: BrowserCommand<[source: string]> = async (
	_context,
	source,
) => {
	const { parseFrontMatter } = await import('@burger-editor/core');
	return JSON.stringify(parseFrontMatter(source).data);
};

/**
 * `client` プロジェクトに登録するコマンド
 */
export const frontMatterCommands = { parseFrontMatterAsJson };
