# `@burger-editor/file-io`

Node.jsで、BurgerEditorの設定ファイルを読み込み、ページのファイルを読み書きするための共通パッケージ。`@burger-editor/local`（ブラウザの編集画面が付いたCMSサーバー）と、`@burger-editor/cli`・`@burger-editor/mcp-server`（AIエージェント向けのCLIとMCPサーバー）が共通で使う。

## インストール

```sh
yarn add @burger-editor/file-io
```

`@burger-editor/core`と`@burger-editor/blocks`は、依存パッケージとして一緒にインストールされる。

## 関連パッケージ

| パッケージ                                    | 関係                                                                        | 使い分け                                              |
| --------------------------------------------- | --------------------------------------------------------------------------- | ----------------------------------------------------- |
| [`@burger-editor/core`](../core/)             | ブロックの仕様を定義している。`file-io`が依存する                           | `file-io`の動作に必要である                           |
| [`@burger-editor/blocks`](../blocks/)         | 標準のカタログを提供する。`file-io`が依存する                               | `file-io`の動作に必要である                           |
| [`@burger-editor/local`](../local/)           | ブラウザの編集画面が付いたCMSサーバー。`file-io`を使う                      | 通常の編集に使う。`file-io`も一緒にインストールされる |
| [`@burger-editor/cli`](../cli/)               | AIエージェントとスクリプト向けのCLI。`file-io`を使う                        | スクリプトで一括編集するときに使う                    |
| [`@burger-editor/mcp-server`](../mcp-server/) | MCPプロトコルで操作するサーバー。`file-io`を使う                            | AIエージェントと連携するときに使う                    |
| [`@burger-editor/build`](../build/)           | 公開ページ用のランタイムの初期化コードを、設定から生成する。`file-io`を使う | Viteやesbuildでビルドするときに使う                   |

## 提供する機能

| 機能                                                                                                                                                   | API                                                                                                            |
| ------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| `burgereditor.config.*`の読み込み（cosmiconfigで、`package.json`がある祖先のディレクトリまでさかのぼって探索する。ファイルを直接指定することもできる） | `resolveConfig(searchFrom?, { configPath? })`・`clearConfigCache()`・`ConfigFileError`                         |
| ページのHTMLの読み書き（Front Matterと編集可能領域を扱い、Prettierで整形する）                                                                         | `loadContent(...)`・`saveContent(...)`・`FileNotFoundError`                                                    |
| ファイルを、途中の内容が読まれないように置き換えて書き込む                                                                                             | `writeFileAtomically(...)`                                                                                     |
| HTMLファイルのツリーの作成（ディスクのディレクトリか、論理パスの一覧から作成する）                                                                     | `generateFileTree(dir)`・`buildFileTreeFromLogicalPaths(input)`                                                |
| 論理パスと実際のファイル名の相互変換（`virtualTree.enabled: true`のとき）                                                                              | `loadResolverState(documentRoot, pathKey)`・`registerEntry`・`setLogicalPath`・`toDiskPath`・`listEntries`など |
| ユーザーが入力したパス（実際のファイルのパス、論理パス、末尾が`/`のパスなど）を、`documentRoot`の中の絶対パスに変換                                    | `resolvePathInput(input, config, resolverState)`                                                               |
| jsdomによるDOMの提供（`@burger-editor/core`をNode.jsで使えるようにする）                                                                               | このパッケージをインポートするだけで有効になる                                                                 |
| CSSの文字列を読み込んだ、独立したjsdomのdocumentの作成（`core`のスタイルオプションの検出をNode.jsで使えるようにする）                                  | `createStylesheetDocument(cssTexts)`                                                                           |

## 使用例

### 設定の解決

```ts
import { resolveConfig } from '@burger-editor/file-io';

const { config, configPath } = await resolveConfig();
// config: BurgerEditorConfig（documentRoot, editableArea, catalog, virtualTree, ...）
// configPath: string | null（読み込んだburgereditor.config.{js,mjs,ts,cjs}の絶対パス。見つからなければnull）
```

JavaScriptとTypeScriptの設定ファイル（`.js`・`.mjs`・`.cjs`・`.ts`・`.mts`・`.cts`）は、同じプロセスの中で再読み込みできる。`clearConfigCache()`を呼び出してから`resolveConfig()`を呼び出すと、ファイルが変更されていれば再読み込みする。設定ファイルからインポートした別のファイルは、再読み込みしない。

次の場合は`ConfigFileError`をスローする。

- 指定したファイルが存在しない
- 設定ファイルの読み込み中に例外が発生した
- 設定の値が正しくない

`ConfigFileError`の`configPath`は、その設定ファイルの絶対パスである。メッセージは元のエラーと同じで、元のエラーは`cause`で参照できる。

### ページの読み書き

```ts
import { loadContent, saveContent, FileNotFoundError } from '@burger-editor/file-io';
import { NoEditableAreaError } from '@burger-editor/core';

const result = await loadContent(filePath, '.content', '<div class="content"></div>');
if (result instanceof NoEditableAreaError) {
	// editableAreaのセレクタに一致する要素がなかった
} else {
	// result: { editableContent, frontMatter, hasFrontMatter }
	// 変更していないFront Matterの値は、ファイルに書かれていた表記のまま書き込む
	await saveContent(filePath, '<p>updated</p>', '.content', result.frontMatter);
}
```

### 仮想ファイルツリー

```ts
import { loadResolverState, toDiskPath } from '@burger-editor/file-io';

const { state, invalid } = await loadResolverState(documentRoot, 'path');
// state.diskToLogical: Map<'42.html', 'foo/bar/about.html'>
// state.logicalToDisk: Map<'foo/bar/about.html', '42.html'>
// invalid: ResolverInvalidEntry[]（Front Matterに問題があり、スキップしたファイルの一覧）

const diskFile = toDiskPath(state, 'foo/bar/about.html'); // → '42.html'（登録されていなければnull）
```

#### 問題のあるファイルの扱い（`strict`）

`v4.0.0-alpha.68`以降の`loadResolverState`は、Front Matterに問題があるファイルを、デフォルトではスキップする。スキップしたファイルは`state`に登録せず、理由と一緒に`invalid`に追加して、残りのファイルの処理を続行する。

| `reason`                  | 意味                                                                                       |
| ------------------------- | ------------------------------------------------------------------------------------------ |
| `missing-key`             | Front Matterに`pathKey`で指定したキーがない                                                |
| `invalid-type`            | `pathKey`の値が文字列でない（数値など）                                                    |
| `empty-path`              | `pathKey`の値が空文字列か、`/`だけである（先頭の`/`を取り除くと空になる）                  |
| `javascript-front-matter` | Front MatterがJavaScriptで書かれている（`---js`・`---javascript`）。実行せずにスキップする |

`{ strict: true }`を渡すと、問題のあるファイルが1つでもあれば例外をスローする。

```ts
// デフォルト：CLIやMCPサーバーのように、問題のあるファイルがあっても処理を続行する
const { state, invalid } = await loadResolverState(documentRoot, 'path');
// invalid = [
//   { file: '1.html', reason: 'missing-key', message: '...' },
//   ...
// ]

// strict：ローカルサーバーの起動時のように、問題のあるファイルがあれば停止する
const { state } = await loadResolverState(documentRoot, 'path', { strict: true });
// 問題があれば例外をスローするので、invalidは常に空になる
```

次の場合は、`strict`の値に関係なく、常に例外をスローする。

- ファイルの読み込みに失敗した場合（`EACCES`・`EBUSY`・`EIO`など）。Front Matterの問題ではなく、ファイルシステムの障害だからである
- 複数のファイルが同じ論理パスを指定している場合（`PathConflictError`）。論理パスがどのファイルを指すのかを特定できないためである

### パスの変換

```ts
import { resolvePathInput } from '@burger-editor/file-io';

resolvePathInput('about.html', config, null); // → <documentRoot>/about.html
resolvePathInput('/about.html', config, null); // → <documentRoot>/about.html
resolvePathInput('/foo/', config, null); // → <documentRoot>/foo/index.html
resolvePathInput('foo/bar.html', config, state); // virtualTreeが有効なら、stateを参照して実際のファイルのパスを返す
```

## 設計判断

### `local`・`cli`・`mcp-server`で共有する

`local`・`cli`・`mcp-server`は、すべて`file-io`でページのファイルを読み書きする。設定・パスの解釈・Front Matterの解析が共通なので、ブラウザの編集画面で編集した場合と、AIエージェントが編集した場合の結果は必ず一致する。

### DOMは最初に使うときに作成する

このパッケージをインポートした時点では、`globalThis`に`document`や`DOMParser`などのアクセサだけを定義する。アクセサが最初に参照されたときに、jsdomを読み込んでDOMを作成する。このため、DOMを使わないCLIのコマンド（`catalog-list`など）では、jsdomの読み込みに時間がかからない。

Vitestの`jsdom`環境のように、`globalThis.document`がすでに存在する場合は何もしない。

### 設定ファイルは`package.json`がある祖先のディレクトリまで探索する

cosmiconfigの`searchStrategy`に`'project'`を指定している（cosmiconfig v9以降のオプション）。CLIやMCPサーバーをサブディレクトリで起動しても、プロジェクトのルートにある設定ファイルが見つかる。

### 設定ファイルを直接指定できる（`configPath`・`BGE_CONFIG`）

1つのリポジトリに本体のサイトと子サイトの設定がある場合などのために、探索をせずに設定ファイルを直接読み込める。使い方と優先順位は、`resolveConfig`のJSDocを参照。

- `BGE_CONFIG`は、各パッケージのエントリーポイントではなく、`resolveConfig`が読み込む。`local`・`cli`・`mcp-server`のいずれから起動しても、同じ設定ファイルを使う
- 指定したファイルが存在しない場合はrejectする。探索で見つからなかった場合とは違い、デフォルト値は使わない。デフォルト値では`documentRoot`がカレントディレクトリになり、設定ファイルを指定した意図と異なるためである

### 先頭の`/`は`documentRoot`を表す

`resolvePathInput('/about.html', ...)`は、OSのルートではなく、`documentRoot`の直下にある`about.html`のパスを返す。AIエージェントが`/about.html`と書くときは、ほぼ確実に、プロジェクトの`about.html`を指すためである。

### `loadContent`と`saveContent`の動作

- `saveContent`は、ファイルに書き込んだ内容の全体を返す。保存の後に他者がページを変更したかどうかは、ファイルを読み直さず、この戻り値と比較して判断する
- `saveContent`は、ファイルを直接上書きせず、同じディレクトリの一時ファイルに書き込んでから置き換える（`writeFileAtomically(...)`としても使える）。上書きすると、書き込みの途中で読み込んだ側に、空や途中までの内容が見えるためである
  - パーミッションと所有者は変わらない。シンボリックリンクはリンクのまま、リンク先を置き換える
  - 拡張属性とACLは引き継がない。LinuxでPOSIX ACLのあるファイルは、所有グループの権限が、ACLのmaskの値になる
  - 書き込み中にプロセスが強制終了されると、一時ファイル（`.<名前>.<乱数>.tmp`）が残ることがある
  - 次の場合は置き換えず、直接上書きする（途中の内容が読まれることがある）
    - ハードリンクがある
    - 所有者かパーミッションを引き継げない
    - 通常のファイルでない
    - リンク先のないシンボリックリンクである
    - 置き換えが拒否された（`EACCES`、`EPERM`、`EBUSY`、`EXDEV`、`EROFS`、`ENAMETOOLONG`）
  - 書き込み権限のないファイルも置き換えないので、上書きと同じくエラーになる
- `loadContent`は、ファイルがなければ`newFileContent`の内容で作成する
  - 表示するだけでファイルを作成したくない場合は、`{ createMissingFile: false }`を渡す（例：`local`でページを開くとき）
  - ファイルがないことをエラーとして扱いたい場合は、呼び出す前に`fs.access`で確認する（例：`cli`の`pageConcat`が、`source`のページを読み込むとき）
- `editableArea`を指定した`saveContent`は、ファイルがなければ`FileNotFoundError`をスローする。読み込んでから保存するまでの間に、ファイルが削除されたことを検出するためである
  - `{ newFileContent }`を渡すと、それをテンプレートにしてファイルを作成し、保存する（例：`local`で開いたページを初めて保存するとき）
- `editableArea`のセレクタに一致する要素がない場合は、`NoEditableAreaError`になる。`loadContent`は戻り値として返し、`saveContent`は例外としてスローする。ファイルがHTML文書全体でも断片でも、動作は同じである

## ライセンス

Dual Licensed under MIT OR Apache-2.0
