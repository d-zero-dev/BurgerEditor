/**
 * baserCMS のリリースから、v3 の管理画面を再現する素材を `src/fixtures/` に書き出す。
 *
 * ```sh
 * yarn workspace @burger-editor/storybook import-fixtures <baserCMS の git リポジトリ> [<ref>]
 * ```
 *
 * 読んだ ref とコミットは `SOURCE.json` に記録する。しくみは `import.mjs`。
 * @module
 */

import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { importFixtures } from './import.mjs';

const [repo, ref] = process.argv.slice(2);
if (!repo) {
	throw new Error('usage: import-fixtures <path to the baserCMS git repository> [<ref>]');
}

const outDir = path.join(
	path.dirname(fileURLToPath(import.meta.url)),
	'..',
	'src',
	'fixtures',
);
// `yarn workspace` は package のディレクトリで実行するので、相対パスは呼び出した場所（`INIT_CWD`）から読む
const callerDirectory = process.env.INIT_CWD ?? process.cwd();
const result = await importFixtures({
	repo: path.resolve(callerDirectory, repo),
	...(ref ? { ref } : {}),
	outDir,
});

// eslint-disable-next-line no-console
console.info(
	`${result.fileCount} files from ${result.ref} (${result.commit.slice(0, 9)}) → ${outDir}`,
);
