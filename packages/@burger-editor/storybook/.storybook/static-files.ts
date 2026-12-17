import type { Plugin } from 'vite';

import fs from 'node:fs';
import path from 'node:path';

/**
 * 他のパッケージのビルド成果物を、指定の URL で配る（開発サーバーと `storybook build` の両方）。
 *
 * `ContentArea` は親ページの `<link>` を `href` のファイル名（`bge_style_default.css` など）で探すので、
 * `?url` の import のようにファイル名にハッシュが付く配り方は使えない。`staticDirs` はディレクトリ単位で、
 * `@burger-editor/css` のように成果物とソースが同じ階層にあるパッケージの一部のファイルだけを配れない。
 * @param files URL のパス（先頭の `/` なし）→ 元のファイルの絶対パス
 */
export function staticFiles(files: ReadonlyMap<string, string>): Plugin {
	return {
		name: 'bge-static-files',
		configureServer(server) {
			server.middlewares.use((request, response, next) => {
				let pathname: string;
				try {
					pathname = decodeURIComponent((request.url ?? '').split('?')[0] ?? '');
				} catch {
					// 不正なエスケープは、このプラグインの対象ではない
					next();
					return;
				}
				const file = files.get(pathname.replace(/^\//, ''));
				if (!file) {
					next();
					return;
				}
				let content: Buffer;
				try {
					content = fs.readFileSync(file);
				} catch {
					// 他の package のウォッチビルドが書き換えている最中など。例外にせず、次へ流す（404 になる）
					next();
					return;
				}
				response.setHeader('Content-Type', contentType(file));
				response.end(content);
			});
		},
		generateBundle() {
			for (const [fileName, file] of files) {
				this.emitFile({ type: 'asset', fileName, source: fs.readFileSync(file) });
			}
		},
	};
}

const CONTENT_TYPES: Readonly<Record<string, string>> = {
	'.css': 'text/css',
	'.woff': 'font/woff',
	'.woff2': 'font/woff2',
	'.ttf': 'font/ttf',
	'.eot': 'application/vnd.ms-fontobject',
	'.svg': 'image/svg+xml',
};

/**
 * 拡張子から Content-Type を決める
 * @param file
 */
export function contentType(file: string) {
	return CONTENT_TYPES[path.extname(file).toLowerCase()] ?? 'application/octet-stream';
}

/**
 * ディレクトリ直下のファイルを、`<prefix>/<ファイル名>` の URL にする
 * @param directory
 * @param prefix
 * @param filter 配るファイル名の条件
 */
export function filesIn(
	directory: string,
	prefix: string,
	filter: (name: string) => boolean = () => true,
) {
	if (!fs.existsSync(directory)) {
		// 配るファイルは、他のパッケージのビルド成果物。未ビルドの生の ENOENT では、原因が分からない
		throw new Error(
			`${directory} is not found. run "yarn build" at the repository root first.`,
		);
	}
	return fs
		.readdirSync(directory, { withFileTypes: true })
		.filter((entry) => entry.isFile() && filter(entry.name))
		.map((entry): [string, string] => [
			`${prefix}/${entry.name}`,
			path.join(directory, entry.name),
		]);
}
