# `@burger-editor/cli`

BurgerEditor v4のプロジェクトを、AIエージェント（Claude Codeなど）、スクリプト、CIから操作する非対話型のCLI。標準出力には、常にJSONだけを出力する。

AIエージェント向けツールも、このパッケージの`src/agent-tools/`で定義している。`@burger-editor/mcp-server`と、`@burger-editor/local`のAgent Hubは、この定義を登録して公開する。

## クイックスタート

プロジェクトのルートに、最小の`burgereditor.config.js`を置く。設定ファイルは[`@burger-editor/local`](../local/#クイックスタート)と共通である。

```js
/** @type {import('@burger-editor/local').LocalServerConfigUserSettings} */
export default {
	documentRoot: './src',
	assetsRoot: './public',
};
```

最初に、次のコマンドを実行する。

```sh
# プロジェクトのページのツリーを表示する
npx @burger-editor/cli page-list

# 1つのページの内容を表示する
npx @burger-editor/cli page-get about.html

# 解決済みの設定を確認する
npx @burger-editor/cli config-resolve
```

`page-list`がJSONを返せば、インストールは成功している。

## 関連パッケージ

| パッケージ                                    | 役割                                                           | 使う場面                                                                               |
| --------------------------------------------- | -------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| [`@burger-editor/cli`](./)（このパッケージ）  | 非対話型のCLIと、エージェント向けツールの定義                  | スクリプト、パイプライン、CIに組み込む。人がコマンドを直接実行する                     |
| [`@burger-editor/mcp-server`](../mcp-server/) | MCPサーバー（AIクライアント向けのインターフェース）            | Claude Desktop、Claude Code、Cursor、ClineなどのAIクライアントから、自然言語で操作する |
| [`@burger-editor/local`](../local/)           | ブラウザの編集画面とHTTPサーバー（Agent Hubを含む）            | 編集者がGUIで操作する。CLIやMCPサーバーと同じ`burgereditor.config.js`を使う            |
| [`@burger-editor/core`](../core/)             | エディタエンジンの本体と、カスタムアイテムを実装するための基盤 | 独自のブロックやアイテムを実装する                                                     |
| [`@burger-editor/file-io`](../file-io/)       | ファイルの読み書きと、論理パスの解決                           | このCLIが内部で使う。直接依存する必要はない                                            |

## インストールと使い方

コマンドは`npx`で実行する。

```sh
npx @burger-editor/cli <subcommand> [args] [flags]
```

`package.json`の`bin`では、コマンド名を指定していない。グローバルにインストールすると、スコープを除いた`cli`という汎用的なコマンド名になる。

引数の詳細は`npx @burger-editor/cli --help`で確認できる。

### 設定ファイルを指定する

デフォルトでは、カレントディレクトリから`burgereditor.config.*`を探索する。1つのリポジトリで複数のサイトの設定を使い分けるときは、`--config <path>`か環境変数`BGE_CONFIG`で、読み込むファイルを指定する。`--config`は、すべてのサブコマンドで使える。両方を指定した場合は`--config`を優先する。

```sh
npx @burger-editor/cli page-list --config ./burgereditor.child.config.js
BGE_CONFIG=./burgereditor.child.config.js npx @burger-editor/cli page-list
```

どのファイルが読み込まれたかは、`config-resolve`の`configPath`で確認できる。

- 指定したファイルが存在しない場合や、`--config`にパスがない場合はエラーになる
- `--config`はサブコマンドの後に書く。`npx @burger-editor/cli --config x page-list`の順では受け付けない
- `--config`を2回以上指定した場合は、最後の値を使う

どの設定ファイルを読み込むかの規則は、`@burger-editor/file-io`の`resolveConfig`のJSDocを参照。

## 設計判断

- 成功したときは、標準出力に1行のJSONだけを出力する。設定ファイルの読み込み中に標準出力へ書き込まれた内容（`dotenv`のメッセージなど）は、標準エラー出力に出力する。JSONを最後まで書き込んでから、プロセスを終了する
- 書き込む内容を表すJSON（spec）は、`--spec`、`--spec-file`、標準入力の順に優先して受け取る。ファイルか標準入力で渡せば、シェルの引用符をエスケープする必要がない
- `page-create`は、既存のファイルを上書きしない（`fs.writeFile`を`flag: 'wx'`で実行する）。`page-rename`は、移動に失敗すると、移動のために作成したディレクトリを削除する
- エージェント向けツールは、`src/agent-tools/tools/*.ts`で1つのツールにつき1回だけ定義し、`agentTools`配列としてエクスポートする。`mcp-server`（stdio）と`local`のAgent Hub（HTTP/WebSocket）は、同じ配列を登録する。このため、どちらから呼び出しても、入力・出力・エラーの仕様は同じである
- `block-move`の`to`は、移動した後の並びでの位置を表す（「ブロック操作」を参照）
- 先頭が`/`のパスは、`documentRoot`からのパスとして扱う（「パス指定」を参照）

## 標準出力・標準エラー出力・終了コード

- 標準出力（stdout）：成功したときのJSONだけを出力する
- 標準エラー出力（stderr）：エラーのJSON、警告、デバッグ情報を出力する
- 終了コード：成功は0、失敗は1である

エラーは、標準エラー出力に1行のJSONで出力する。形式（`src/agent-tools/errors.ts`の`agentErrorSchema`）は、MCPツールのエラーや、Agent Hubの`POST /api/agent/invoke`のエラーと同じである。

```json
{ "error": "not-found", "message": "ENOENT: no such file or directory, open '...'" }
```

| フィールド      | 型         | 説明                                                                                                                    |
| --------------- | ---------- | ----------------------------------------------------------------------------------------------------------------------- |
| `error`         | `string`   | エラーの種類を表す短いコード（`invalid`・`not-found`・`exists`・`range`・`no-such-area`・`stale`・`read-required`など） |
| `message`       | `string`   | 何が起きたかの説明。次にすべきことを含む場合もある                                                                      |
| `next`          | `string[]` | 復旧のために、次に実行する操作                                                                                          |
| `readToken`     | `string`   | `readToken`の検証に失敗したときに返す新しいトークン                                                                     |
| `currentBlocks` | `object[]` | 先頭から最大20ブロックの要約（`{ index, id, text }`の配列）。再試行するブロックを特定するために使う                     |

`next`・`readToken`・`currentBlocks`は、返す情報がある場合だけ含まれる。

`invalid`は、代替テキストのないリンク画像・ポップアップ画像や、キャプションも代替テキストもないカルーセルのスライドを保存しようとしたときにも返る。この場合、ファイルには何も書き込まない。

## 保存時の補正

アイテムのデータを書き込む`block-insert`・`block-replace`・`item-update`・`page-create`は、編集画面で保存するときと同じ補正をデータに適用する。補正には標準のアイテム（`@burger-editor/blocks`）の定義だけを使い、プロジェクト独自のアイテムの定義は読み込まない。

たとえば、画像の2枚目以降の`media`が空の場合は、設定ファイルの`mediaQueries`の先頭の値を使う（`mediaQueries`を省略した場合は`(max-width: 767px)`）。

## specの渡し方

`block-insert`・`block-replace`・`item-update`・`front-matter-set`・`page-create`は、書き込む内容を表すJSON（spec）を、次の優先順位で受け取る。

1. `--spec '{"catalog":"h2",...}'`：JSON文字列を直接指定する
2. `--spec-file ./block.json`：JSONファイルのパスを指定する
3. 標準入力：`--spec`と`--spec-file`を指定せず、標準入力がTTYでない場合に読み込む

```sh
# 標準入力で渡す
echo '{"catalog":"h2","items":[[{"name":"title-h2","data":{"titleH2":"見出し"}}]]}' \
  | npx @burger-editor/cli block-insert about.html 0

# --specで直接渡す
npx @burger-editor/cli block-replace about.html 3 \
  --spec '{"catalog":"wysiwyg","items":[[{"name":"wysiwyg","data":{"wysiwyg":"<p>本文</p>"}}]]}'

# --spec-fileで渡す
npx @burger-editor/cli block-insert about.html 0 --spec-file ./hero.json

# Front Matter全体を置き換える
echo '{"title":"新タイトル"}' \
  | npx @burger-editor/cli front-matter-set about.html --replace
```

## パス指定

ページのパスは、次のどちらでも指定できる。

- 実際のファイルのパス（`documentRoot`の中のファイルを指す絶対パスか相対パス）
- 論理パス（`virtualTree.enabled: true`のときに、Front Matterの`path`キーに書いた値。キーは`virtualTree.pathKey`で変更できる）

先頭の`/`は、OSのルートではなく`documentRoot`を表す。AIエージェントが`/about.html`と書くときは、ほぼ確実に、プロジェクトの`about.html`を指すためである。`documentRoot`の外を指すパス（`../`など）は、`@burger-editor/file-io`の`resolvePathInput`が`invalid`エラーで拒否する。

```sh
npx @burger-editor/cli page-get about.html
npx @burger-editor/cli page-get /about.html        # 上と同じ（documentRootが起点）
npx @burger-editor/cli page-get foo/bar.html       # 仮想ファイルツリーが有効なら、論理パスとして検索する
npx @burger-editor/cli page-get /                  # → documentRoot/<indexFileName>
```

## コマンド一覧

どのコマンドも、成功すると標準出力に1行のJSONを出力する。失敗すると、前述のエラーのJSONを標準エラー出力に出力し、終了コード1で終了する。サブコマンドは`src/bin.ts`の`commands`で定義している。

### ページ操作

| コマンド                           | 説明                                                                                                                                                      |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `page-list`                        | `documentRoot`の中のページをツリーで返す。`invalidPages`（後述）も含む                                                                                    |
| `page-get <path>`                  | Front Matterと、それを除いたファイルの内容全体を返す                                                                                                      |
| `page-create <path> [--spec ...]`  | `newFileContent`をテンプレートにして、新しいページを作成する。同じパスで同時に実行しても、成功するのは1つだけである                                       |
| `page-delete <path>`               | ファイルを削除する                                                                                                                                        |
| `page-rename <from> <to>`          | ファイルを移動する。失敗すると、移動のために作成したディレクトリを削除する                                                                                |
| `page-copy <from> <to>`            | ファイルを複製する                                                                                                                                        |
| `page-concat <target> <source...>` | `source`のページの編集可能領域の内容を、`target`のページの編集可能領域の末尾に追加する。`source`は1つ以上必要で、存在しないページを指定するとエラーになる |

### Front Matter

| コマンド                                           | 説明                                                                                                              |
| -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `front-matter-get <path>`                          | Front Matterを返す                                                                                                |
| `front-matter-set <path> [--spec ...] [--replace]` | デフォルトではspecをマージする（指定したキーを上書きし、ほかのキーは残す）。`--replace`を付けると全体を置き換える |

### ブロック操作

| コマンド                                                               | 説明                                                                                                   |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `page-blocks <path>`                                                   | ページにあるすべてのブロックの要約（`index`・`id`・`name`・`itemNames`・`text`・`headings`など）を返す |
| `block-get <path> <index>`                                             | 1つのブロックのデータ（`data`）とHTML（`html`）を返す                                                  |
| `block-insert <path> <atIndex> [--spec ...] [--dry-run]`               | `atIndex`の位置にブロックを挿入する。`0`は先頭、ブロックの数以上の値は末尾になる                       |
| `block-replace <path> <index> [--spec ...] [--dry-run]`                | 指定した`index`のブロックを置き換える                                                                  |
| `block-delete <path> <index> [--dry-run]`                              | 指定した`index`のブロックを削除する                                                                    |
| `block-move <path> <from> <to> [--dry-run]`                            | ブロックを移動する。`to`は、移動した後の並びでの位置である                                             |
| `block-duplicate <path> <index> [--dry-run]`                           | ブロックを複製し、直後に挿入する。複製したブロックには`id`を付けない                                   |
| `block-ensure-id <path> <index>`                                       | `id`がないブロックに、`bge-<n>`という`id`を付ける。すでに`id`がある場合は変更しない                    |
| `item-update <path> <blockIndex> <itemIndex> [--spec ...] [--dry-run]` | ブロックの中の1つのアイテムのデータに、specをマージする。省略したフィールドは変更しない                |

`block-move`の`to`は、`Array.prototype.splice`で要素を取り除いてから挿入するときの位置と同じである。たとえば、A・B・C・Dの順に並んだブロックで`block-move about.html 0 2`を実行すると、B・C・A・Dの順になる。

`index`はブロックを追加・削除・移動するとずれるが、`id`は変わらない。

#### `--dry-run`（プレビュー）

書き込みをするブロック操作のコマンドのうち、上の表に`[--dry-run]`と書いたものは、`--dry-run`を付けると、ファイルを更新せずに結果を確認できる。書き込まれるはずの編集可能領域のHTMLを、`previewContent`に入れて返す。CIやレビューで差分を確認するときに使う。

```bash
npx @burger-editor/cli block-insert about.html 0 --dry-run --spec '{...}'
# → { "path": "about.html", "atIndex": 0, "dryRun": true, "previewContent": "<...>" }
```

`--dry-run`には副作用がない。空のファイルを残さないように、対象のページが存在しない場合は「Cannot dry-run mutation on a non-existent page」というエラーを返す。

### スキーマと設定の参照

| コマンド                 | 説明                                                                                                       |
| ------------------------ | ---------------------------------------------------------------------------------------------------------- |
| `catalog-list`           | カタログにあるブロックの一覧（カテゴリ・表示名・名前）を返す                                               |
| `catalog-get <name>`     | カタログにある1つのブロックの定義と、`block-insert --spec`にそのまま渡せるテンプレート（`template`）を返す |
| `item-list`              | 標準のアイテムの名前の一覧を返す                                                                           |
| `item-schema <name>`     | アイテムのテンプレートと、データのキーの一覧（`fields`と`dataKeys`、後述）を返す                           |
| `style-options-list`     | ブロックオプションダイアログで選べるスタイルオプション（`--bge-options-{カテゴリ}--{値名}`）の一覧を返す   |
| `container-options-list` | コンテナ（`grid`・`inline`・`float`）のレイアウトの選択肢を返す                                            |
| `config-resolve`         | 解決済みの設定の要約を返す                                                                                 |

`style-options-list`は、組み込みの`generalCSS`と、設定の`stylesheets`から、エディタと同じ規則でスタイルオプションを検出する。戻り値の`axes`は、カテゴリごとに値を並べたオブジェクトである。`--container-type grid`などを付けると、その種類のコンテナで使えるカテゴリだけを返す。

`container-options-list`には、グリッドの折り返し基準幅は含まれない。この幅は、`style-options-list`の`_grid_repeat-min-inline-size`というカテゴリで確認する。

### CLIのサブコマンドがないツール

次のツールは、エージェント向けツール（`src/agent-tools/tools/`）としてのみ提供し、MCPサーバーかAgent Hubから呼び出す。

- `page_update`：複数の操作（`BlockOp[]`）を一括で適用する。CLIでは、`block-*`と`item-update`を順番に実行して代替する
- `editor_state_get`：編集画面を開いているタブと、その状態を返す。CLIには、代わりになるコマンドがない
- `editor_wait_for_event`：編集画面のイベントを待つ。CLIには、代わりになるコマンドがない

## `readToken`（書き込む前にページを読み取る）

エージェント向けツールで既存のページを変更するには、直前にそのページを読み取ったときの`readToken`が必要である。`readToken`は、ファイルの内容のハッシュを含むトークンである。

- `readToken`を渡さないと、`read-required`で失敗する
- 読み取った後にファイルの内容が変わっていると、`stale`で失敗する

ディスクに直接適用する場合は、どちらのエラーにも、新しい`readToken`と`currentBlocks`が含まれる。このため、エージェントは、ページをもう一度読み取らなくても再試行できる。`local`に転送する場合は含まれないことがあるので、そのときはページを読み取り直す。

CLIのサブコマンドには、`readToken`は必要ない。`src/handlers.ts`の関数を直接呼び出すためである。`page-blocks`は、エージェント向けの`page_blocks`を内部で2回呼び出し（1回目で`readToken`を受け取り、2回目でブロックの一覧を受け取る）、2回目の結果だけを返す。

`readToken`には署名がない。「読み取ってから書き込む」という手順を守らせるためのもので、セキュリティ境界ではないためである（`src/agent-tools/read-token.ts`の`computeContentHash()`のJSDocを参照）。

## ブロックのspecのフィールド

```ts
interface BlockSpec {
	catalog?: string; // 設定のcatalogにあるブロック名。その定義をテンプレートとして使う
	name?: string; // catalogを使わずに、ブロック名を直接指定する
	containerProps?: object; // `{ type: 'grid', columns: 3 }`など
	classList?: string[];
	style?: Record<string, string>;
	items?: BlockItemStructure; // [[{ name: 'title-h2', data: { titleH2: '...' } }]]
}
```

アイテムのデータのキーは、キャメルケースで書く。たとえば、`data-bge="title-h2"`のキーは`titleH2`である。詳細は[`skills/editing-burger-editor-pages/references/blocks-and-items.md`](../../../skills/editing-burger-editor-pages/references/blocks-and-items.md)を参照。

## `invalidPages`（スキップしたページの一覧）

`virtualTree.enabled: true`のプロジェクトには、Front Matterに`pathKey`で指定したキーがないファイル（移行前のファイルや、リダイレクトのために残したファイルなど）が含まれることがある。CLIとMCPサーバーは、このようなファイルがあっても停止せず、スキップして処理を続行する。スキップしたファイルは、`page-list`の戻り値の`invalidPages`で確認できる。

```json
{
	"tree": [/* ... */],
	"documentRoot": "...",
	"invalidPages": [{ "file": "1.html", "reason": "missing-key", "message": "..." }]
}
```

`reason`は、`'missing-key'`・`'invalid-type'`・`'empty-path'`・`'javascript-front-matter'`のいずれかである。それぞれの意味は[`@burger-editor/file-io`のREADME](../file-io/README.md)を参照。

ファイルの読み込みに失敗した場合（`EACCES`・`EBUSY`・`EIO`など）は、`invalidPages`に含めず、常にエラーにする。ファイルの内容の問題ではなく、実行環境の障害だからである。

`@burger-editor/local`の起動時のように、Front Matterに問題があるファイルが見つかったら処理を停止したい場合は、`@burger-editor/file-io`の`loadResolverState(..., { strict: true })`を直接呼び出す。

## `fields`と`dataKeys`（アイテムのデータのキー）

`item-schema <name>`の戻り値には、アイテムのデータのキー（キャメルケース）の一覧が2つ含まれる。どちらも、テンプレートのHTMLにある`data-bge`属性から求める。

- `fields`：`data-bge`属性を1つずつ解析して集めたキー
- `dataKeys`：テンプレート全体を`@burger-editor/frozen-patty`で読み取って（`itemExport`）得たキー

```bash
npx @burger-editor/cli item-schema image
# → { name: "image", template: "...", fields: [...],
#      dataKeys: ["alt","aspectRatio","caption","command","height","href",
#                 "loading","media","node","path","scale","scaleType",
#                 "style","target","width"] }
```

データのキーは、編集画面の入力欄の名前ではなく、テンプレートの`data-bge`属性で決まる。`wysiwyg`のようにカスタム要素で編集するアイテムや、`image`のように入力欄の名前とキーが一致しないアイテム（`bge-lazy`と`loading`など）でも、`dataKeys`でキーを確認できる。

`dataKeys`で分かるのはキーの名前だけで、値の配列の深さは分からない。`data-bge-list`が入れ子になっているアイテムでは、内側のリストにあるキーの値は配列の配列になる（`carousel`のスライドの中の`<picture data-bge-list>`など）。配列の深さは、戻り値の`template`の入れ子を見て判断する。

## JavaScript API

サブコマンドの処理は、JavaScriptやTypeScriptから関数として呼び出せる。ブロックを指定する`target`には、`{ index }`（並び順）か`{ id }`（`blockEnsureId`で付けた`id`）のどちらかを渡す。

```ts
import { loadContext, readBlocks, blockEnsureId, blockReplace } from '@burger-editor/cli';

const ctx = await loadContext();
const blocks = await readBlocks(ctx, 'about.html');
console.log(blocks.length);

const { id } = await blockEnsureId(ctx, 'about.html', { index: 0 });
await blockReplace(
	ctx,
	'about.html',
	{ id },
	{
		catalog: 'h2',
		items: [[{ name: 'title-h2', data: { titleH2: '新しい見出し' } }]],
	},
);
```

各関数のシグネチャと戻り値は`src/handlers.ts`を参照。

### `exports`

| サブパス                      | 内容                                                                                                                                                                     |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `@burger-editor/cli`          | `loadContext`、サブコマンドの処理をする関数、`agentTools`と、エージェント向けツールに関するAPI（`AgentError`・`agentErrorSchema`・`readToken`を扱う関数など）            |
| `@burger-editor/cli/block-op` | `blockOpSchema`（zod）と`BlockOp`型だけ。Node.jsの組み込みモジュールに依存しないので、ブラウザ向けのバンドル（`@burger-editor/local`のクライアント）からインポートできる |

## 開発者向けの注意

- サブコマンドを追加するときは、`src/handlers.ts`に処理を実装し、`src/bin.ts`の`commands`に登録する
- エージェント向けツールとしても公開するときは、`src/agent-tools/tools/*.ts`で定義し、`src/agent-tools/index.ts`の`agentTools`に追加する。`mcp-server`と`local`は配列を登録しているだけなので、変更する必要はない
- 出力するJSONの形の変更は、破壊的変更として扱う。CHANGELOGに移行の例を必ず書く

## ライセンス

Dual Licensed under MIT OR Apache-2.0
