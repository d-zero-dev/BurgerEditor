---
name: building-burger-editor-projects
description: Set up and customize a BurgerEditor v4 project — configure burgereditor.config.js, wire up @burger-editor/mcp-server for an AI client, define custom block catalogs and items, and add CSS custom-property style axes. Use this skill when the user wants to introduce BurgerEditor into a project, connect an AI agent to it, add a custom block or item type, or add a new style axis (margin, width, background color, etc.) that other blocks can select — as distinct from editing content on an already-configured project.
license: (MIT OR Apache-2.0)
metadata:
  author: d-zero-dev
  version: '1.0.0'
---

# BurgerEditor v4プロジェクト構築

このスキルは、制作者や開発者が行う設定作業を扱う。BurgerEditor v4の導入、AIクライアントの接続、独自のブロックやアイテムの追加、スタイルオプションのカテゴリの追加などである。設定ファイルやカスタムブロックの定義を変更するときだけ使用する。

**既存のサイトのコンテンツを編集するだけなら、`editing-burger-editor-pages`スキルを使用する。**

## MCPサーバーの接続

```jsonc
{
	"mcpServers": {
		"burger-editor": {
			"command": "npx",
			"args": ["-y", "@burger-editor/mcp-server"],
		},
	},
}
```

- デフォルトのモードは`--mode auto`である。ツールを呼び出すたびに、ローカル開発サーバー（`bge`）に接続できるかを確認する。接続できれば`local`（ブラウザと連携する）、接続できなければ`disk`（ファイルを直接操作する）として動作する
- `--mode local`か`--mode disk`を指定すると、モードを固定できる
- トークンが必要なのは、`bge`がループバックアドレス（`localhost`・`127.0.0.1`・`::1`）以外のアドレス（LANのIPアドレスなど）で待ち受けている場合だけである。MCPサーバーは、環境変数`BGE_AGENT_TOKEN`か、`bge`が起動時に自動生成する`<configDir>/.burgereditor/agent-token`からトークンを読み込む
- `.burgereditor/`は、このトークンのファイルを保存するディレクトリである。必ず`.gitignore`に追加する

## `burgereditor.config.{js,mjs,ts,cjs}`の主要キー

設定ファイルは、`package.json`がある祖先のディレクトリまでさかのぼって探索される。`burgereditor.config.json`は探索の対象外で、`--config`か環境変数`BGE_CONFIG`で指定した場合だけ読み込まれる。

`documentRoot`（HTMLの配置先）と`assetsRoot`（画像・CSS・JSの配置先）を指定する。省略すると、`documentRoot`は設定ファイルのディレクトリ、`assetsRoot`は`documentRoot`と同じディレクトリになる。

| キー            | 役割                                                                                                                                                                                                                                                                                                                                                  |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `editableArea`  | 編集可能領域を指定するセレクタ。一致する要素がページにないと、`no-such-area`エラーになる（「`no-such-area`エラーの調査」を参照）                                                                                                                                                                                                                      |
| `catalog`       | ブロックカタログ。独自の定義を追加する方法は、`references/custom-blocks.md`を参照                                                                                                                                                                                                                                                                     |
| `stylesheets`   | 編集エリアに読み込むCSS。`style_options_list`が読み込むのは、組み込みのCSSと、ここに指定したCSSだけである。**スタイルオプションのカテゴリを追加したら、そのCSSファイルを必ずここに追加する**                                                                                                                                                          |
| `classList`     | 編集エリアのルート要素に付けるクラス                                                                                                                                                                                                                                                                                                                  |
| `virtualTree`   | `{ enabled, pathKey }`。有効にすると、Front Matterのうち、`pathKey`で指定したキーの値を論理パスとして扱う                                                                                                                                                                                                                                             |
| `indexFileName` | `/`で終わるパスに補完するファイル名（デフォルトは`index.html`）                                                                                                                                                                                                                                                                                       |
| `mediaQueries`  | 画像の2枚目以降（`<source>`）に付けるメディアクエリーの候補（文字列の配列）。先頭の値がデフォルト値になり、エージェントによる保存でも、空の`media`にはこの値が入る。省略すると`['(max-width: 767px)']`になる                                                                                                                                          |
| `itemOptions`   | 標準アイテムのオプション。`carousel.patterns`に、カルーセルで選べるパターンを配列で指定する。省略すると、組み込みのパターンを使う。項目の意味と独自のパターンの書き方は、[`@burger-editor/runtime`の`docs/carousel-patterns.md`](https://github.com/d-zero-dev/BurgerEditor/blob/dev/packages/@burger-editor/runtime/docs/carousel-patterns.md)を参照 |
| `agent`         | `{ enabled }`（`enabled`のデフォルトは`true`）。`false`にすると、Agent Hubのエンドポイント自体が無効になる                                                                                                                                                                                                                                            |

## `no-such-area`エラーの調査

`editableArea`のセレクタに一致する要素がページにないと、このエラーになる。エラーメッセージの末尾に、候補のセレクタ（`candidates near root: ...`）が表示される。この候補と、`config_resolve`が返す解決済みの設定を照合し、セレクタの誤りか、対象のページに要素がないのかを特定する。

## `references/`を参照する条件

- カスタムブロックやカスタムアイテムを定義するとき、または`data-bge`の記法を確認するときは、`references/custom-blocks.md`を参照する
- スタイルオプションのカテゴリ（余白・幅・背景色など）を追加するときは、`references/style-axes.md`を参照する
