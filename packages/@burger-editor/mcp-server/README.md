# `@burger-editor/mcp-server`

[![npm version](https://badge.fury.io/js/@burger-editor%2Fmcp-server.svg)](https://badge.fury.io/js/@burger-editor%2Fmcp-server)

AIクライアント（Claude Desktop、Claude Code、Cursor、Clineなど）から、自然言語でBurgerEditor v4のプロジェクトを操作するためのMCP（Model Context Protocol）サーバー。stdioトランスポートで動作する。

ページ・ブロック・Front Matterを読み書きするAIエージェント向けツール28個と、v3互換のツール3個を公開する。カレントディレクトリから`burgereditor.config.{js,mjs,ts,cjs}`を探索し、見つかったプロジェクトを操作の対象にする。

エージェント向けツールは、[`@burger-editor/cli`](../cli/)の`src/agent-tools/tools/*.ts`で定義している。このパッケージは、それをまとめた`agentTools`配列を登録するだけである。

`@burger-editor/local`のサーバーが起動していれば、ツールの呼び出しをそのサーバーに転送する。このとき、対象のページをブラウザのタブで開いていれば、ブロックの変更はそのタブに直接適用される。サーバーが起動していなければ、ディスク上のファイルに直接適用する。この動作は`--mode`で変更できる（「起動オプション」を参照）。

## クイックスタート

次の手順で接続する。

1. プロジェクトに`burgereditor.config.js`があることを確認する（[`@burger-editor/local`](../local/#クイックスタート)の最小の例で十分である）
2. AIクライアントのMCPの設定に、下の設定を追加する（ほかのクライアントの設定は「AIクライアント別の接続設定」を参照）
3. AIクライアントを再起動し、「ページツリーを見せて」のように話しかける

Claude Desktopの場合、最小の設定は次のとおりである。

```json
{
	"mcpServers": {
		"burger-editor": {
			"command": "npx",
			"args": ["-y", "@burger-editor/mcp-server"]
		}
	}
}
```

## 関連パッケージ

| パッケージ                                          | 役割                                                           | 使う場面                                                                    |
| --------------------------------------------------- | -------------------------------------------------------------- | --------------------------------------------------------------------------- |
| [`@burger-editor/mcp-server`](./)（このパッケージ） | MCPサーバー（AIクライアント向けのインターフェース）            | AIクライアントから、自然言語で操作する                                      |
| [`@burger-editor/cli`](../cli/)                     | 非対話型のCLI（標準出力にはJSONだけを出力する）                | スクリプト、パイプライン、CIに組み込む。人がコマンドを直接実行する          |
| [`@burger-editor/local`](../local/)                 | ブラウザの編集画面とHTTPサーバー                               | 編集者がGUIで操作する。MCPサーバーやCLIと同じ`burgereditor.config.js`を使う |
| [`@burger-editor/core`](../core/)                   | エディタエンジンの本体と、カスタムアイテムを実装するための基盤 | 独自のブロックやアイテムを実装する                                          |

## インストール

グローバルにインストールするか、`npx`で実行する。

```sh
# グローバルにインストールする
yarn global add @burger-editor/mcp-server

# インストールせずに実行する
npx -y @burger-editor/mcp-server
```

4.0.0-alpha.68以降、公開しているコマンド名（`bin`）は`bge-mcp-server`だけである。`mcp-server`という汎用的な名前にすると、`node_modules/.bin/`やグローバルの`PATH`で、ほかのMCPサーバーのパッケージと衝突するためである。

- `npx @burger-editor/mcp-server`でも、このコマンドが実行される。npmは、`bin`が1つだけのパッケージでは、コマンド名に関係なくその`bin`を実行する
- グローバルにインストールした後は、`bge-mcp-server`コマンドで起動できる

## AIクライアント別の接続設定

stdioトランスポートに対応しているMCPクライアントであれば、いずれからでも使える。代表的なAIクライアントの設定を次に示す。

### Claude Desktop

次の設定ファイルに書く。

- macOS：`~/Library/Application Support/Claude/claude_desktop_config.json`
- Windows：`%APPDATA%\Claude\claude_desktop_config.json`

```json
{
	"mcpServers": {
		"burger-editor": {
			"command": "npx",
			"args": ["-y", "@burger-editor/mcp-server"]
		}
	}
}
```

### Claude Code

次のコマンドで追加する。

```sh
claude mcp add burger-editor -- npx -y @burger-editor/mcp-server
```

または、プロジェクトのルートの`.mcp.json`に書く。

```json
{
	"mcpServers": {
		"burger-editor": {
			"command": "npx",
			"args": ["-y", "@burger-editor/mcp-server"]
		}
	}
}
```

### Cursor

プロジェクトのルートの`.cursor/mcp.json`に書く。ファイルがなければ作成する。

```json
{
	"mcpServers": {
		"burger-editor": {
			"command": "npx",
			"args": ["-y", "@burger-editor/mcp-server"]
		}
	}
}
```

### Cline

ClineのMCP Serversの画面で「Configure」タブを開き、「Configure MCP Servers」を押すと、設定ファイルが開く。その`mcpServers`に追加する。

```json
{
	"mcpServers": {
		"burger-editor": {
			"command": "npx",
			"args": ["-y", "@burger-editor/mcp-server"],
			"disabled": false,
			"autoApprove": []
		}
	}
}
```

## 起動オプション

| フラグ     | 環境変数          | デフォルト値                              | 説明                                                              |
| ---------- | ----------------- | ----------------------------------------- | ----------------------------------------------------------------- |
| `--mode`   | `BGE_MCP_MODE`    | `auto`                                    | ツールの呼び出しを、`local`に転送するか、ディスクに直接適用するか |
| `--url`    | `BGE_LOCAL_URL`   | `http://localhost:5255`                   | 転送先の`@burger-editor/local`のURL                               |
| `--config` | `BGE_CONFIG`      | なし（`burgereditor.config.*`を探索する） | 読み込む設定ファイルのパス                                        |
| なし       | `BGE_AGENT_TOKEN` | なし                                      | `local`に接続するときのトークン                                   |

フラグと環境変数の両方を指定した場合は、フラグを優先する。

```json
{
	"mcpServers": {
		"burger-editor": {
			"command": "npx",
			"args": ["-y", "@burger-editor/mcp-server", "--mode", "local"],
			"env": { "BGE_LOCAL_URL": "http://localhost:5255" }
		}
	}
}
```

### `--mode`

| 値      | 動作                                                                                                                                                                               |
| ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `auto`  | `local`の`GET /api/agent/status`に問い合わせる。応答があれば`local`に転送し、応答がなければディスクに直接適用する。セッションの途中で`local`が起動・停止しても、自動的に切り替わる |
| `local` | 常に`local`に転送する。接続できなければ`local-unreachable`エラーになる                                                                                                             |
| `disk`  | `local`には問い合わせず、常にディスクに直接適用する                                                                                                                                |

### `--config`

指定すると、設定ファイルを探索せずに、このファイルを読み込む。

- ファイルが存在しない場合、ディスクに直接適用する呼び出しはエラーになる。`local`への転送には影響しない
- `--config`の後にパスがない場合は、起動時にエラーで終了する
- 相対パスは、サーバーのプロセスのカレントディレクトリを基準に解決する。カレントディレクトリはAIクライアントによって異なるので、絶対パスで指定するのが確実である
- 設定ファイルを`--config`か`BGE_CONFIG`で指定して`local`を起動しているときは、同じファイルを指定する。このファイルによって、ディスクに直接適用するときの設定と、トークンを読み込むディレクトリが決まる

### `BGE_AGENT_TOKEN`

トークンが必要なのは、`local`がループバックアドレス（`localhost`・`127.0.0.1`・`::1`）以外のアドレス（LANのIPアドレスなど）で待ち受けている場合だけである。

設定しない場合は、設定ファイルと同じディレクトリの`.burgereditor/agent-token`を自動的に読み込む。`local`は、起動するたびにトークンを生成し、このファイルに書き込む。このため、`local`と同じマシンで使うときは、設定する必要がない。

別のマシンの`local`に接続するときや、トークンを明示的に指定したいときは、`local`の起動時に表示されるURLの`token`の値を設定する。トークンは`Authorization: Bearer`ヘッダーで送信する。

### 1つのリポジトリで複数のサイトを扱う

本体サイトと子サイトを別々の設定ファイルで運用している場合は、サイトごとにサーバーを登録し、`--config`と`--url`をそれぞれの`local`に合わせる。1つのサーバーのプロセスが扱う設定ファイルは、1つだけである。

```json
{
	"mcpServers": {
		"burger-editor-main": {
			"command": "npx",
			"args": ["-y", "@burger-editor/mcp-server", "--url", "http://localhost:5255"]
		},
		"burger-editor-child": {
			"command": "npx",
			"args": [
				"-y",
				"@burger-editor/mcp-server",
				"--config",
				"/path/to/project/burgereditor.child.config.js",
				"--url",
				"http://localhost:5256"
			]
		}
	}
}
```

`--config`を指定すると、起動時のログの`starting`の行に`config=<path>`が出力される。AIクライアントのログで、どちらのサーバーかを区別できる。`BGE_CONFIG`で指定した場合は出力されない。

実際に使われている`documentRoot`などの設定は、`config_resolve`ツールで確認できる。

## プログラムからの起動

```ts
import { run } from '@burger-editor/mcp-server';

const handle = await run();

// サーバーを停止するとき
await handle[Symbol.asyncDispose]();
```

## v3互換ツール（3個）

| ツール                     | パラメータ                         | 戻り値                                           |
| -------------------------- | ---------------------------------- | ------------------------------------------------ |
| `get_block_type`           | なし                               | 一般的なv3のブロックの種類を説明するテキスト     |
| `get_block_data_params_v3` | `blockName: string`                | 指定したブロックに必要なデータのパラメータの一覧 |
| `create_block_v3`          | `blockName: string`、`data: array` | 生成したv3のブロックのHTML                       |

たとえば、Claudeに次のように指示する。

```
text-imageブロックを作成して。テキストは「ようこそ」、画像は「/images/welcome.jpg」、altは「ようこそ画像」で。
```

Claudeは、`create_block_v3`を自動的に呼び出す。

## AIエージェント向けツール（28個）

ツールの説明、入力スキーマ、annotationsは、[`@burger-editor/cli`](../cli/)の`src/agent-tools/tools/*.ts`で定義している。

「readToken」の列に✓があるツールには、直前にそのページを読み取ったときの`readToken`を渡す。渡さないと`read-required`で、ページの内容が変わっていると`stale`で失敗する（`page_blocks`の1回目の呼び出しだけは、渡さなくてよい）。詳細は、[`skills/editing-burger-editor-pages/SKILL.md`](../../../skills/editing-burger-editor-pages/SKILL.md)と、`cli/src/agent-tools/read-token.ts`のJSDocを参照。

### ページ操作

| ツール        | 説明                                                                                                                        | readToken |
| ------------- | --------------------------------------------------------------------------------------------------------------------------- | :-------: |
| `page_list`   | `documentRoot`の中のページをツリーで返す。`invalidPages`も含む                                                              |           |
| `page_get`    | Front Matterと、それを除いたファイルの内容全体を返す                                                                        |           |
| `page_blocks` | ページにあるすべてのブロックの要約を返す。2回に分けて呼び出す（後述）                                                       |     ✓     |
| `page_create` | 新しいページを作成する。最初のブロックも指定できる。同じパスのページがすでに存在する場合は、`exists`で失敗する              |           |
| `page_delete` | ページを削除する                                                                                                            |     ✓     |
| `page_rename` | ページの名前を変更する。別のディレクトリへの移動もできる。変更先がすでに存在する場合は、上書きせずに`exists`で失敗する      |     ✓     |
| `page_copy`   | ページを複製する。複製先がすでに存在する場合は、`exists`で失敗する                                                          |     ✓     |
| `page_concat` | `sources`のページの編集可能領域の内容を、`to`のページの編集可能領域の末尾に追加する。`sources`には1つ以上のページを指定する |     ✓     |

- `page_blocks`は、1回目の呼び出しでは、ブロックの数や`readToken`などを返し、ブロックの一覧は返さない。その`readToken`を渡して2回目を呼び出すと、要約の一覧を返す
- `page_create`は、まだ存在しないページを作成するので、`readToken`が必要ない。同じパスで同時に実行しても、成功するのは1つだけである
- `page_concat`には、`sources`のすべてのページの`readToken`を渡す。`to`がすでに存在する場合は、`to`の`readToken`も必要である

### Front Matter

| ツール             | 説明                                                                                        | readToken |
| ------------------ | ------------------------------------------------------------------------------------------- | :-------: |
| `front_matter_get` | Front Matterを返す                                                                          |           |
| `front_matter_set` | Front Matterを更新する。デフォルトではマージし、`replace: true`を指定すると全体を置き換える |     ✓     |

### ブロック操作

操作するブロックは、`target: { index }`（並び順）か`target: { id }`（`block_ensure_id`で付けた`id`）で指定する。`index`はブロックを追加・削除・移動するとずれるが、`id`は変わらない。

| ツール            | 説明                                                                                                                                  | readToken |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------- | :-------: |
| `block_get`       | 1つのブロックのデータ（`data`）とHTML（`html`）を返す                                                                                 |     ✓     |
| `block_insert`    | `index`の位置に、`spec`から生成したブロックを挿入する                                                                                 |     ✓     |
| `block_replace`   | `target`のブロックを、`spec`から生成したブロックに置き換える                                                                          |     ✓     |
| `block_delete`    | `target`のブロックを削除する                                                                                                          |     ✓     |
| `block_move`      | `target`のブロックを移動する。`to`は、移動した後の並びでの位置である                                                                  |     ✓     |
| `block_duplicate` | `target`のブロックを複製し、直後に挿入する。複製したブロックには`id`を付けない                                                        |     ✓     |
| `block_ensure_id` | `id`がないブロックに、`bge-<n>`という`id`を付ける。すでに`id`がある場合は変更しない                                                   |     ✓     |
| `item_update`     | ブロックの中の1つのアイテムのデータに、指定したデータをマージする。省略したフィールドは変更しない                                     |     ✓     |
| `page_update`     | レンダリング済みのHTML（`blockHtml`）を使う複数の操作（`BlockOp[]`）を、順番に適用する。すべての操作が成功したときだけ、1回で保存する |     ✓     |

この表のツールのうち、`block_get`と`block_ensure_id`以外は、`dryRun: true`を指定できる。指定すると、書き込まずに`diff: { before, after }`を返す。

アイテムのデータを書き込む`block_insert`・`block_replace`・`item_update`・`page_create`・`page_update`は、編集画面で保存するときと同じ補正をデータに適用する。

- `page_update`では、`insert`と`replace`の`blockHtml`に含まれるアイテムも補正する
- ブラウザのタブを使わずにディスクに書き込むときは、標準のアイテム（`@burger-editor/blocks`）の定義だけを使って補正する
- たとえば、画像の2枚目以降の`media`が空の場合は、設定ファイルの`mediaQueries`の先頭の値を使う（`mediaQueries`を省略した場合は`(max-width: 767px)`）

### スキーマと設定の参照

この節のツールには、`readToken`は必要ない。

| ツール                   | 説明                                                                                                                                                                                |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `catalog_list`           | カタログにあるブロックの一覧（カテゴリ・表示名・名前）を返す                                                                                                                        |
| `catalog_get`            | カタログにある1つのブロックの定義と、`spec`にそのまま渡せる`template`を返す                                                                                                         |
| `item_list`              | 標準のアイテムの名前の一覧を返す                                                                                                                                                    |
| `item_schema`            | アイテムのテンプレートと、データのキーの一覧（キャメルケースの`dataKeys`）を返す                                                                                                    |
| `style_options_list`     | ブロックオプションダイアログで選べるスタイルオプション（`--bge-options-{カテゴリ}--{値名}`）の一覧を返す。`containerType`を指定すると、その種類のコンテナで使えるカテゴリだけを返す |
| `container_options_list` | コンテナ（`grid`・`inline`・`float`）のレイアウトの選択肢を返す。グリッドの折り返し基準幅は含まれず、`style_options_list`で確認する                                                 |
| `config_resolve`         | 解決済みの設定の要約を返す                                                                                                                                                          |

### 編集画面の状態（`local`との連携）

この節のツールにも、`readToken`は必要ない。

| ツール                  | 説明                                                                                                                                                                  |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `editor_state_get`      | 編集画面を開いているタブの一覧（`sessions`）と、その状態（`revision`や`uiState`など）を返す。`local`に接続できないときは、空の`sessions`を返す                        |
| `editor_wait_for_event` | 編集画面のイベント（UIの状態の変化、保存、ページの作成・削除・名前の変更など）をロングポーリングで待つ。`local`が必要で、接続できないときは`local-required`で失敗する |

## 応答と動作の仕様

- エージェント向けツールの結果は、`JSON.stringify`した文字列として、MCPの`text`コンテンツに入れて返す。MCPクライアントで`JSON.parse`する必要がある
- 設定と仮想ファイルツリーの情報は、最初に必要になったときに読み込み、それ以降の呼び出しで再利用する。読み込みに失敗した場合は、次の呼び出しでもう一度読み込む
- 失敗しても例外をスローせず、`isError: true`を付けた応答を返すので、MCPのセッションは終了しない。検証の失敗、ファイルの読み書きの失敗、`readToken`の不一致、`local`に接続できない場合のすべてが対象である
- 書き込みをするツールが成功すると、応答に`appliedTo`（`'browser'`か`'disk'`）が含まれる。変更をどこに適用したかを示す情報で、どちらの場合もツールの使い方は同じである。読み取り専用のツールの応答には含まれない
- `dryRun: true`の応答には、`deleted`や`moved`のような、操作が完了したことを表すフィールドは含まれない
- `editableArea`のセレクタに一致する要素がページにないときは、エラーメッセージに、候補のセレクタ（`candidates near root: #site-header, .content, .sidebar`など）を付ける。設定ファイルのセレクタの書き間違いを見つけるために使う

### エラーの形式

エージェント向けツールのエラーは、`{ error, message, next?, readToken?, currentBlocks? }`という形式のJSONで返す。この形式は`@burger-editor/cli`の`agentErrorSchema`で定義していて、CLIが標準エラー出力に出力するエラーや、`local`の`POST /api/agent/invoke`のエラーと同じである。

`local`に転送した呼び出しが失敗したときは、`error`と`message`だけを返す。`read-required`か`stale`で失敗したら、`page_blocks`でページを読み取り直し、新しい`readToken`を受け取る。

## アーキテクチャ

```
┌─────────────────┐
│  AI Assistant   │  (Claudeなど)
│   (MCP Client)  │
└────────┬────────┘
         │ MCP Protocol (stdio)
         │
┌────────▼────────┐
│  @burger-editor │
│   /mcp-server   │
└────────┬────────┘
         │
         ├─► @burger-editor/cli      (agentToolsの定義。ディスクに適用するときは、run()を直接呼び出す)
         │       │
         │       ├─► @burger-editor/file-io  (設定、ファイルの読み書き、パスの変換)
         │       └─► @burger-editor/core     (ブロックの操作、Front Matter、HTMLの判定)
         │
         ├─► @burger-editor/local    (HTTP: POST /api/agent/invoke。接続できるときに転送する)
         │
         ├─► @burger-editor/core      (v3互換)
         ├─► @burger-editor/legacy    (v3互換)
         └─► @burger-editor/migrator  (v3互換)
```

## トラブルシューティング

### 起動時のログ

サーバーは、起動時に次の形式のログを標準エラー出力に出力する。標準出力はMCPのプロトコルだけに使うので、ログを出力しない。

```
[burger-editor mcp] starting (pid 12345, mode=auto, url=http://localhost:5255)
[burger-editor mcp] ready on stdio (boot 8ms) — v3 + agent tools registered
```

Claude Code、Claude Desktop、CursorなどのAIクライアントは、サーバーの標準エラー出力を自分のログに転送する。このログで、サーバーが起動したかどうかと、どの段階で失敗したかを確認できる。

不正な`--mode`、ツールの登録の失敗、トランスポートの接続の失敗によって起動できなかったときは、次の形式で出力する。

```
[burger-editor mcp] FATAL during startup: <message>
<stack trace>
```

モジュールの読み込みに失敗したときは、`[burger-editor mcp] FATAL: <message>`とスタックトレースを出力する。

### サーバーが起動しない

1. Node.jsのバージョンが、このリポジトリの標準（`package.json`の`volta.node`を参照）と一致していることを確認する
2. パッケージが正しくインストールされていることを確認する。次のコマンドを実行し、`ready on stdio`の行が表示されれば、サーバーは起動している（Ctrl+Cで終了する）

```sh
npx @burger-editor/mcp-server
```

### AIクライアントがツールを認識しない

1. AIクライアントを完全に終了し、再起動する（Claude Desktopでは、メニューから終了し、Dockからも消えたことを確認する）
2. 設定のJSONの構文が正しいことを確認する
3. Clineでは、設定の`disabled`が`false`になっていることを確認する
4. プロジェクトのルートに`burgereditor.config.{js,mjs,ts,cjs}`があることを確認する

`tools/list`が空になるときは、AIクライアントに設定したコマンドでサーバーが起動することを確認する（「サーバーが起動しない」を参照）。`mcp-server`というコマンド名は、ほかのパッケージと衝突するのを避けるため、公開していない。

## 検索キーワード

トラブルシューティングや仕様の確認には、次の検索語が役立つ。

- 「BurgerEditor MCP server dryRun diff」
- 「BurgerEditor MCP --mode auto local disk」
- 「BGE_AGENT_TOKEN unauthorized」
- 「bge-mcp-server PATH collision」（公開しているコマンド名は`bge-mcp-server`だけで、汎用的な`mcp-server`は公開していない）
- 「MCP catalog_get template field」
- 「BurgerEditor item_schema dataKeys」

## ライセンス

Dual Licensed under MIT OR Apache-2.0
