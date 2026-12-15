# `@burger-editor/file-io`

Node 側のファイル I/O 集約パッケージ。`@burger-editor/local`（ブラウザ UI 付き CMS サーバー）と`@burger-editor/cli`/`@burger-editor/mcp-server`（AI エージェント向け非対話レイヤー）が**共有**して使う。

## Installation

```sh
yarn add @burger-editor/file-io
```

`@burger-editor/core`と`@burger-editor/blocks`は依存として一緒にインストールされる。

## Related Packages

| パッケージ                                    | 関係                                                      | 使い分け                                       |
| --------------------------------------------- | --------------------------------------------------------- | ---------------------------------------------- |
| [`@burger-editor/core`](../core/)             | ブロック仕様の定義元（依存）                              | file-io 単独不可                               |
| [`@burger-editor/blocks`](../blocks/)         | 標準カタログ（依存）                                      | file-io 単独不可                               |
| [`@burger-editor/local`](../local/)           | ブラウザ UI 付き CMS サーバー。file-io を利用             | 通常の編集はこちら経由（file-io は内包される） |
| [`@burger-editor/cli`](../cli/)               | AI エージェント／スクリプト向け CLI。file-io を利用       | スクリプト経由のバッチ編集はこちら経由         |
| [`@burger-editor/mcp-server`](../mcp-server/) | MCP プロトコル経由の操作。file-io を利用                  | AI エージェント統合はこちら経由                |
| [`@burger-editor/build`](../build/)           | 公開ページの runtime を設定から組み立てる。file-io を利用 | Vite・esbuild のビルドはこちら経由             |

## 提供する機能

| 機能                                                                                                      | エントリ                                                                                                        |
| --------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `burgereditor.config.*`ローダー（cosmiconfig ラッパー、親ディレクトリへ walk-up。ファイルの直接指定も可） | `resolveConfig(searchFrom?, { configPath? })` / `clearConfigCache()`                                            |
| ページ HTML の読み書き（Front Matter + editableArea + prettier）                                          | `loadContent(...)` / `saveContent(...)` / `FileNotFoundError` / `NoEditableAreaError`                           |
| ディスク上のディレクトリツリーから HTML ファイルツリーを構築                                              | `generateFileTree(dir)` / `buildFileTreeFromLogicalPaths(input)`                                                |
| 仮想（論理）パス ↔ 実ファイル名のリゾルバ（`virtualTree.enabled: true`時）                                | `loadResolverState(documentRoot, pathKey)`他、`registerEntry` / `setLogicalPath` / `toDiskPath` / `listEntries` |
| ユーザー入力（実パス / 仮想パス / 末尾スラッシュ等）を documentRoot 配下の絶対パスに正規化                | `resolvePathInput(input, config, resolverState)`                                                                |
| jsdom-backed DOM の **遅延** インストール（`@burger-editor/core`を Node から使えるようにする）            | side-effect import + `ensureDom()`                                                                              |
| CSS 文字列を読み込んだ独立した jsdom 文書（`core`のスタイルオプション検出を Node で動かす）               | `createStylesheetDocument(cssTexts)`                                                                            |

## 使用例

### 設定の解決

```ts
import { resolveConfig } from '@burger-editor/file-io';

const { config, configPath } = await resolveConfig();
// config: BurgerEditorConfig（documentRoot, editableArea, catalog, virtualTree, ...）
// configPath: 解決された burgereditor.config.{js,mjs,ts,cjs} の絶対パス、なければ null
```

JavaScript と TypeScript（`.js`・`.mjs`・`.cjs`・`.ts`・`.mts`・`.cts`）の設定ファイルは、変更されていれば同じプロセスの中でも読み直す（`clearConfigCache()`の後の`resolveConfig()`）。設定ファイルから import した別のファイルは読み直さない。

見つかった設定ファイルが使えないとき（指定したファイルが無い、読み込みで例外が起きた、設定の値が受け付けられない）は、`ConfigFileError`を投げる。`configPath`がそのファイルの絶対パスで、メッセージと`cause`は元のエラーのもの。

### ページの読み書き

```ts
import { loadContent, saveContent, FileNotFoundError } from '@burger-editor/file-io';
import { NoEditableAreaError } from '@burger-editor/core';

const result = await loadContent(filePath, '.content', '<div class="content"></div>');
if (result instanceof NoEditableAreaError) {
	// editableArea セレクタが一致しなかった
} else {
	// result: { editableContent, frontMatter, originalFrontMatter, hasFrontMatter }
	await saveContent(
		filePath,
		'<p>updated</p>',
		'.content',
		result.frontMatter,
		result.originalFrontMatter,
	);
}
```

### 仮想ツリー

```ts
import { loadResolverState, toDiskPath } from '@burger-editor/file-io';

const { state, invalid } = await loadResolverState(documentRoot, 'path');
// state.diskToLogical: Map<'42.html', 'foo/bar/about.html'>
// state.logicalToDisk: 逆引き Map
// invalid: ResolverInvalidEntry[] — Front Matter 不備でスキップされた一覧

const diskFile = toDiskPath(state, 'foo/bar/about.html'); // → '42.html' or null
```

#### lenient（既定）/ strict モード

v4.0.0-alpha.68 以降、`loadResolverState`は **lenient（寛容）モード** をデフォルトとします。Front Matter の`pathKey`が無い/文字列でない/空/正規化後に空、または Front Matter が JavaScript（`---js`）、のいずれかに該当するファイルは`state`に登録せず、`invalid`配列に降格して残りを処理します。

```ts
// Lenient (既定): CLI / MCP agent セッション向け
const { state, invalid } = await loadResolverState(documentRoot, 'path');
// invalid = [
//   { file: '1.html', reason: 'missing-key', message: '...' },
//   ...
// ]

// Strict: local server boot のように、壊れていたら止めたい用途
const { state } = await loadResolverState(documentRoot, 'path', { strict: true });
// 不備があれば throw — invalid は常に空
```

| reason                    | 意味                                                                    |
| ------------------------- | ----------------------------------------------------------------------- |
| `missing-key`             | Front Matter に`pathKey`がない                                          |
| `invalid-type`            | `pathKey`の値が文字列でない（数値など）                                 |
| `empty-path`              | 空文字列、または`/`のみで normalize すると空になる                      |
| `javascript-front-matter` | Front Matter が JavaScript（`---js`/`---javascript`）。実行せずに除ける |

**I/O エラー（EACCES, EBUSY, EIO 等）は strict / lenient どちらでも常に伝搬** します。Front Matter 不備（dirt）だけが lenient で`invalid`に降格され、ファイルシステムの障害は silent mask されません。

**`PathConflictError`（同じ logical path を主張するファイルが複数）も常に throw** します。構造的曖昧性は dirt ではないため。

### パス正規化

```ts
import { resolvePathInput } from '@burger-editor/file-io';

resolvePathInput('about.html', config, null); // → <documentRoot>/about.html
resolvePathInput('/about.html', config, null); // → <documentRoot>/about.html（web-style）
resolvePathInput('/foo/', config, null); // → <documentRoot>/foo/index.html
resolvePathInput('foo/bar.html', config, state); // virtualTree 有効時は state を引いて実ファイル名へ
```

## 重要な設計判断

### Shared by local / cli / mcp-server

fs を触る全パッケージの共通フロントエンド。**同じ config / 同じパス解釈 / 同じ Front Matter パーサ**を共有することで、ブラウザ UI 経由の編集と AI エージェント経由の編集が必ず一致する。

### 遅延 DOM インストール

`./index.js`を import すると`globalThis.document`/`DOMParser`等の**アクセサだけ**が置かれる。最初のアクセスで初めて JSDOM を構築するため、DOM 不要な CLI コマンド（`catalog-list`等）は JSDOM コストを払わない。vitest の`jsdom`環境下では`globalThis.document`が既に存在するため shim は no-op。

### cosmiconfig `searchStrategy: 'project'`

サブディレクトリから CLI/MCP を起動しても、プロジェクトルートの設定が見つかる（cosmiconfig v9+ の挙動）。

### 設定ファイルの直接指定（`configPath` / `BGE_CONFIG`）

1 つのリポジトリに本体サイトと子サイトの設定が並ぶケースのために、探索をせずに設定ファイルを直接読める（使い方と優先順位は`resolveConfig`の JSDoc を参照）。

- `BGE_CONFIG`は各エントリポイントではなく`resolveConfig`自身が読む。local/cli/mcp-server のどれから起動しても同じ設定ファイルに解決される
- 指定したファイルが存在しない場合は reject する。探索で見つからない場合のように既定値へは落とさない（既定値だと`documentRoot`がカレントディレクトリになり、指定した意図と食い違うため）

### Leading `/`は documentRoot 直下

`resolvePathInput('/about.html', ...)`は OS ルートではなく documentRoot 直下を返す。AI エージェントが`/about.html`と書いたとき「about ページ」を意図することがほぼ確実なため。

### `loadContent` / `saveContent`の挙動

- `loadContent`はファイル不在時`newFileContent`で新規作成する。表示するだけでファイルを作りたくない場合（例: `local`でページを開いたとき）は`{ createMissingFile: false }`を渡す。不在を作成ではなくエラーとして扱いたいケース（例: `pageConcat`の source path）では呼び出し前に`fs.access`で確認する
- `saveContent`は外部削除を`FileNotFoundError`で検知（race）。`{ newFileContent }`を渡すと、不在のファイルをそのテンプレートから作成して保存する（例: `local`で開いたページの初回保存）
- editableArea セレクタ不一致時は`NoEditableAreaError`。**フルドキュメント / fragment 共通の挙動**

## メンテナンス責任

- 設定スキーマ（`BurgerEditorConfig`）の追加 → `src/types.ts`を更新し、`local/src/types.ts`の`LocalKeys`も明示追加
- 新 fs 操作の追加 → 必ず`edit-content.spec.ts`か新規 spec でカバー
- DOMParser/jsdom の差し替え検討時は dom-shim のテストを起点に互換性確認
- `loadResolverState`のエラー分類（`missing-key`/`invalid-type`/`empty-path`/`javascript-front-matter`）を追加・変更する場合、`ResolverInvalidEntry.reason`の union 型と test を両方更新

## License

Dual Licensed under MIT OR Apache-2.0
