# `@burger-editor/local`

[![npm version](https://badge.fury.io/js/@burger-editor%2Flocal.svg)](https://badge.fury.io/js/@burger-editor%2Flocal)

ローカルのファイルシステムにあるHTMLを、ブラウザの画面でWYSIWYG編集するためのCMSサーバー。開発者と編集者が使う。HonoのHTTPサーバーと、Viteでビルドした編集画面（Reactの`@burger-editor/client`）を、`bge`コマンドだけで起動できる。

ファイルの読み書き、設定の解決、論理パスの解決は、[`@burger-editor/file-io`](../file-io/)で実装している。`local`は内部でこれを使う。

## クイックスタート

```sh
yarn add -D @burger-editor/local
```

プロジェクトのルートに、最小の`burgereditor.config.js`を置く。

```js
/** @type {import('@burger-editor/local').LocalServerConfigUserSettings} */
export default {
	documentRoot: './src',
	assetsRoot: './public',
};
```

次のコマンドで起動する。

```sh
npx bge
# → http://localhost:5255 が自動で開く
```

`./src`の中のHTMLファイルが、そのまま編集の対象になる。終了するときはCtrl+Cを押す。

## 関連パッケージ

| パッケージ                                     | 役割                                                           | 使う場面                                                                    |
| ---------------------------------------------- | -------------------------------------------------------------- | --------------------------------------------------------------------------- |
| [`@burger-editor/local`](./)（このパッケージ） | ブラウザの編集画面とHTTPサーバー（Agent Hubを含む）            | 編集者がGUIで操作する。GUIで操作するだけなら、このパッケージだけで足りる    |
| [`@burger-editor/cli`](../cli/)                | 非対話型のCLI（`npx @burger-editor/cli <subcommand>`）         | スクリプトやCIから、JSONの入出力で操作する。`local`と同じ設定ファイルを使う |
| [`@burger-editor/mcp-server`](../mcp-server/)  | MCPサーバー（ClaudeやCursorなどから、自然言語で操作する）      | AIエージェントから操作する。`cli`で定義したツールを使う                     |
| [`@burger-editor/core`](../core/)              | エディタエンジンの本体と、カスタムアイテムを実装するための基盤 | 独自のブロックやアイテムを実装する                                          |
| [`@burger-editor/file-io`](../file-io/)        | ファイルの読み書き、設定の解決、論理パスの解決                 | `local`が内部で使う。直接依存する必要はない                                 |

`local`は、`core`・`file-io`・`blocks`・`cli`・`inspector`に依存する。`cli`と`mcp-server`は`local`に依存せず、同じ`burgereditor.config.js`を読み込む。

## インストール

```sh
yarn add @burger-editor/local
```

## CLI

```sh
npx bge                          # サーバーを起動する（デフォルトはhttp://localhost:5255）
npx bge search "margin=normal"   # HTMLの中のCSS変数を検索する
npx bge search --help            # 検索の使い方を表示する
npx bge --config ./burgereditor.child.config.js   # 設定ファイルを指定して起動する（後述）
```

`--config <path>`は、`bge`と`bge search`のどちらでも使える。

### `bge search`のクエリー

カテゴリと値名には、スタイルオプションのCSS変数`--bge-options-{カテゴリ}--{値名}`の名前に含まれるものを書く。

- `{カテゴリ}={値名}`：値名が一致するブロックを検索する
- `{カテゴリ}=*`：値名に関係なく、そのカテゴリを指定しているブロックを検索する
- `{カテゴリ}={値名1},{値名2}`：いずれかの値名に一致するブロックを検索する（OR検索）
- 複数のクエリー：すべてのクエリーに一致するブロックを検索する（AND検索）

結果は、ファイルの絶対パスと行番号で出力する。`--url`を付けると、`http://localhost:5255/file.html:354`のようなURLの形式で出力する。

## `burgereditor.config.js`

プロジェクトのルートに置く。カレントディレクトリから、`package.json`がある祖先のディレクトリまで、cosmiconfigでさかのぼって探索する。

`burgereditor.config.*`のうち、探索で見つかるのは、拡張子が`.js`・`.mjs`・`.ts`・`.cjs`のファイルである。`burgereditor.config.json`は探索の対象外だが、`--config`で直接指定すれば読み込める。

### 設定項目

どの項目も省略できる。

| キー                | 型                                                                 | デフォルト値                                         | 説明                                                                                                                                             |
| ------------------- | ------------------------------------------------------------------ | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `documentRoot`      | `string`                                                           | 設定ファイルがあるディレクトリ                       | HTMLを置くディレクトリ                                                                                                                           |
| `assetsRoot`        | `string`                                                           | `documentRoot`と同じディレクトリ                     | 画像、CSS、JavaScriptを置くディレクトリ                                                                                                          |
| `version`           | `string`                                                           | `'0.0.0-unknown'`                                    | 設定ファイルのバージョン                                                                                                                         |
| `port`              | `number`                                                           | `5255`                                               | サーバーのポート番号                                                                                                                             |
| `host`              | `` 'localhost' \| `${number}.${number}.${number}.${number}` ``     | `'localhost'`                                        | サーバーのホスト名かIPアドレス。`0.0.0.0`と`::`を指定するとエラーになる                                                                          |
| `lang`              | `string`                                                           | `'en'`                                               | 編集画面の`<html lang>`に設定する言語                                                                                                            |
| `stylesheets`       | `string[]`                                                         | `[]`                                                 | 編集エリアに読み込むCSS                                                                                                                          |
| `classList`         | `string[]`                                                         | `[]`                                                 | 編集エリアのルート要素に付けるクラス                                                                                                             |
| `editableArea`      | `string \| null`                                                   | `null`                                               | 編集可能領域（ページのHTMLのうち、編集する部分）を指定するセレクタ                                                                               |
| `indexFileName`     | `string`                                                           | `'index.html'`                                       | `/`で終わるパスに対応するファイル名                                                                                                              |
| `catalog`           | `BlockCatalog`                                                     | `defaultCatalog`                                     | ブロックカタログ                                                                                                                                 |
| `newFileContent`    | `string`                                                           | `''`                                                 | 新しいページのテンプレート。ファイルは、最初に保存したときに作成される（仮想ファイルツリーでは、新規作成のダイアログを確定したときに作成される） |
| `filesDir`          | `string \| FileDirSettings \| { image, pdf, video, audio, other }` | `assetsRoot`                                         | アップロードしたファイルの保存先のディレクトリ。ファイルの種類ごとに指定できる                                                                   |
| `sampleImagePath`   | `` `/${string}` \| `https://${string}` \| `base64:${string}` ``    | `${filesDir.image.clientPath}/sample.png`            | サンプル画像のパス                                                                                                                               |
| `sampleFilePath`    | 同上                                                               | `${filesDir.other.clientPath}/sample.pdf`            | サンプルファイルのパス                                                                                                                           |
| `googleMapsApiKey`  | `string \| null`                                                   | `null`                                               | Google MapsのAPIキー                                                                                                                             |
| `mediaQueries`      | `string[]`                                                         | なし（画像アイテムが`['(max-width: 767px)']`を使う） | 2枚目以降の画像に付けるメディアクエリーの候補。先頭の値がデフォルト値になる                                                                      |
| `open`              | `boolean`                                                          | `true`                                               | 起動時にブラウザを自動で開くか                                                                                                                   |
| `enableImportBlock` | `boolean`                                                          | `true`                                               | カタログにインポートブロックを追加するか                                                                                                         |
| `healthCheck`       | `{ enabled, interval, retryCount }`                                | `{ enabled: true, interval: 10000, retryCount: 3 }`  | ブラウザによるサーバーの監視（後述）                                                                                                             |
| `virtualTree`       | `{ enabled, pathKey }`                                             | `{ enabled: false, pathKey: 'path' }`                | 仮想ファイルツリー（後述）                                                                                                                       |
| `itemOptions`       | `{ carousel?: { patterns? } }`                                     | `undefined`（組み込みのパターンだけを使う）          | カルーセルのパターン（後述）                                                                                                                     |
| `experimental`      | `{ itemOptions?: { button?, wysiwyg? } }`                          | `undefined`                                          | 実験的機能（後述）                                                                                                                               |
| `agent`             | `{ enabled }`                                                      | `{ enabled: true }`                                  | Agent Hub（後述）を有効にするか                                                                                                                  |

設定は、`GET /config.json`でJSONとしてブラウザに送信する。このため、JSONに変換できる値だけを書く。例外は`itemOptions.carousel.patterns`の`module`で、関数も指定できる。`module`はブラウザに送信せず、`name`・`label`・`useProps`だけを送信する。

### カルーセルのパターン（`itemOptions.carousel.patterns`）

編集画面で選べるカルーセルのパターンを、表示する順に書く。先頭のパターンがデフォルトになる。

省略すると、組み込みのパターンを使う。指定すると、組み込みのパターンを完全に置き換える（マージはしない）。

```js
export default {
	itemOptions: {
		carousel: {
			patterns: [
				'native',
				{
					name: 'cards',
					label: 'カード',
					module: './cards.js',
					useProps: ['slidesPerView'],
				},
			],
		},
	},
};
```

文字列には、組み込みのパターン名を書く。`label`と`useProps`は、組み込みのパターンと同じになる。

オブジェクトの`useProps`には、編集画面に表示して保存するプロパティを、`autoplay`・`loop`・`slidesPerView`・`slidesPerMove`・`accessibleName`から選んで書く。

- `useProps`に書いていないプロパティは、保存するとテンプレートのデフォルト値に戻る。編集画面で保存したときも、エージェントがタブやディスクに書き込んだときも同じである。ただし、設定にないパターン名で保存されたカルーセルでは、デフォルト値に戻らない
- `useProps`を省略すると`[]`になり、上の5つのプロパティはすべてデフォルト値で保存される。組み込みのパターンと同じ名前を付けても、組み込みの`useProps`は引き継がない

次の場合は、起動時にエラーになる。

- 配列が空である
- 文字列で指定した名前が、組み込みのパターンにないか、まだ実装されていない
- `useProps`に、存在しないプロパティを指定した
- 同じ名前のパターンが2つ以上ある
- 独自のパターンに`module`がない

公開ページでは、[`@burger-editor/build`](../build/README.md)のViteとesbuildのプラグインが、この設定の`module`をインポートしてランタイムを初期化する。

- `./`か`../`で始まる`module`は、設定ファイルのディレクトリを基準に解決する
- 関数の`module`は、プラグインでは使えない（ビルドエラーになる）。公開ページのコードで、`initBurgerEditorRuntime()`に直接渡す

### TypeScriptの型の補完

`.js`の設定ファイルでも、JSDocの`@type`を書けば、型の補完を使える。

```js
/** @type {import('@burger-editor/local').LocalServerConfigUserSettings} */
export default {
	documentRoot: './src',
	assetsRoot: './public',
};
```

### 設定ファイルを指定する（`--config`・`BGE_CONFIG`）

設定ファイルは、探索せずに直接指定することもできる。1つのリポジトリで、本体サイトとサブディレクトリの子サイトを別々の設定で編集するときなどに使う。

```sh
npx bge --config ./burgereditor.child.config.js
BGE_CONFIG=./burgereditor.child.config.js npx bge
```

- `--config`、環境変数`BGE_CONFIG`、`burgereditor.config.*`の探索の順に優先する
- ファイル名は自由に決められる。読み込み方は、拡張子（`.js`・`.mjs`・`.cjs`・`.ts`・`.json`・`.yaml`など）で決まる
- 指定したパスが相対パスの場合は、カレントディレクトリを基準に解決する。設定ファイルに書いた`documentRoot`などの相対パスは、探索で見つかった場合と同じく、設定ファイルのディレクトリを基準に解決する
- 指定したファイルが存在しない場合は、エラーで終了する。デフォルト値のまま起動することはない
- 読み込んだ設定ファイルは、起動時に表示される`Config:`の行で確認できる
- `cli`と`mcp-server`でも、同じように`--config`と`BGE_CONFIG`を使える（[cliのREADME](../cli/README.md#設定ファイルを指定する)と[mcp-serverのREADME](../mcp-server/README.md#起動オプション)を参照）

2つのサイトを同時に起動するときは、どちらかの設定で`port`を変える。`port`のデフォルト値は、どちらも`5255`である。

```js
// burgereditor.child.config.js
/** @type {import('@burger-editor/local').LocalServerConfigUserSettings} */
export default {
	documentRoot: './src/child',
	assetsRoot: './public',
	port: 5256,
};
```

- 子サイトが本体サイトの`documentRoot`の中にある場合、本体サイトのページツリーには、子サイトのページも表示される
- `host`にループバックアドレス以外（LANのIPアドレスなど）を指定して2つ同時に起動するときは、設定ファイルを別々のディレクトリに置く
  - 認証に使うトークンは、設定ファイルと同じディレクトリの`.burgereditor/agent-token`に書き込まれる
  - 2つの設定ファイルを同じディレクトリに置くと、後から起動したサーバーがこのファイルを上書きし、先に終了したサーバーが削除してしまう
  - トークンの詳細は、「[ループバックアドレス以外で待ち受けるときのトークン](#ループバックアドレス以外で待ち受けるときのトークン)」を参照

## 仮想ファイルツリー

仮想ファイルツリーは、`documentRoot`の直下に`<id>.html`という名前のファイルが並ぶプロジェクトで、Front Matterの値から編集画面のツリーを生成する機能である。外部のCMSと連携するときなどに使う。デフォルトでは無効である。詳細は[`docs/virtual-tree.md`](./docs/virtual-tree.md)を参照。

### 前提条件

次の条件をすべて満たす必要がある。満たさないファイルが1つでもあると、起動に失敗する。

1. `documentRoot`の直下にあるすべての`*.html`に、Front Matterがある
2. Front Matterの、`pathKey`で指定したキー（デフォルトは`path`）に、空でない文字列が書かれている
3. そのキーの値が、プロジェクトの中で重複していない

このキーの値を「論理パス」と呼ぶ。編集画面のツリーでは、論理パスが表す位置にファイルを表示する。ディスク上のファイル名は変更されない。

### 設定例

```js
export default {
	documentRoot: path.join(import.meta.dirname, 'src'),
	assetsRoot: path.join(import.meta.dirname, 'public'),
	editableArea: '.my-editor',
	virtualTree: {
		enabled: true,
		pathKey: 'path', // 'slug'や'route'などに変更できる
	},
};
```

### 使えるパスの形式

- 先頭の`/`は取り除かれる。`about.html`と`/about.html`は、同じ論理パスになる
- 先頭に`/`が2つ以上続く場合も、すべて取り除かれる（`//foo.html`は`foo.html`になる）
- 先頭の`/`を取り除くと空文字列になる値（`'/'`や`'///'`）は使えない。起動時はエラーになり、APIは400（`EmptyLogicalPathError`）を返す
- `..`か`.`のセグメント、またはNUL文字を含む論理パスは、APIが400で拒否する。保存したのに編集画面から開けないファイルができるのを防ぐためである

### 論理パスが重複して起動できないとき（`PathConflictError`）

重複した論理パスと、それを指定しているファイルの一覧を標準エラー出力に表示し、終了コード1で終了する。

```
Conflicting logical paths in virtual tree:
  - "about.html" claimed by: 1.html, 2.html

Fix the conflicting front matter "path" values in the listed files and retry.
```

重複しているファイルのうち、1つは`path`をそのままにし、ほかのファイルの`path`を別の値に書き換えてから、起動し直す。

### 制限事項

- 新規作成のダイアログでは、IDと論理パスの両方を入力する。IDは自動では採番されない
- 複数のファイルに、同じ論理パスを付けることはできない
- 同時に行われた更新は、サーバーの中の排他制御で1つずつ処理する。1人で使うことを前提にしている
- `..`か`.`のセグメントを含む論理パスがFront Matterに書かれていても、起動時には検査されない。そのページは編集画面から開けないので、Front Matterを直接修正する

### ツリーの表示

仮想ファイルツリーを有効にすると、ツリーのリンクには、論理パスのファイル名とIDが並ぶ（`maintenance.html (10)`など）。

## Agent Hub

AIエージェントの操作を、ブラウザで開いているタブに中継するAPI。エージェントは、`@burger-editor/mcp-server`を通して使う。ツールの定義は、[`@burger-editor/cli`](../cli/)の`agentTools`と共通である。

ブロックの内容を変更するツール（`block_insert`や`item_update`など）の操作は、対象のページを開いているタブに送信する。開いているタブがなければ、ディスク上のファイルに適用する。`block_ensure_id`、Front Matterを変更するツール、ページを作成・削除するツールなどの操作は、常にディスク上のファイルに適用する。

### エンドポイント

| エンドポイント            | 役割                                       |
| ------------------------- | ------------------------------------------ |
| `GET /api/agent/tools`    | ツールの定義の一覧を返す                   |
| `GET /api/agent/status`   | サーバーに接続できるかを確認する           |
| `GET /api/agent/events`   | 状態の変化をロングポーリングで返す（後述） |
| `POST /api/agent/invoke`  | ツールを呼び出す                           |
| `/ws/editor`（WebSocket） | ブラウザのタブと接続する                   |

設定に`agent: { enabled: false }`を書くと、上の表のエンドポイントは、すべて404を返す。

`@burger-editor/mcp-server`は、デフォルトの`--mode auto`では、`local`に接続できるときに、ツールの呼び出しを自動的に転送する。`--mode local`を指定すると、常に転送する。

### 複数のタブで開いているとき

同じページを複数のタブで開いている場合、あるタブで保存すると、ほかのタブには再読み込みを指示する。

エージェントの操作は、ディスクと同じ内容を表示しているタブにのみ送信する。ディスクより古い内容のタブしかない場合は、そのタブに再読み込みを指示し、呼び出しには`stale`エラーを返す。エージェントは、ページを読み取り直してから再実行する。

### エージェントの書き込みの検査

次の内容を保存しようとする書き込みは、編集画面で「決定」を押したときと同じ検査で拒否する。

- 代替テキストのないリンク画像とポップアップ画像（カルーセルのスライドの画像を含む）
- キャプションも代替テキストもないカルーセルのスライド

拒否した書き込みは、タブにもディスクにも反映せず、`invalid`エラーを返す。

`update-item`の操作は、タブの中でアイテムの現在のデータと合成される。このため、サーバーは、ディスク上のHTMLに操作を適用した結果を検査してから、タブに送信する。サーバーで適用した結果は、検査だけに使って破棄する。ファイルに保存するのは、タブで適用した結果である。

### 保存の競合

タブでページを読み込んだ後に、別の場所（ほかのタブ・エージェント・外部のエディタ）で同じページが保存されていると、そのタブで保存しようとしても、ファイルには書き込まれない。`POST /api/content`は409（`conflict`）を返す。先に行われた保存を上書きする方法は、用意していない。

競合の判定に使う情報は、Agent Hubが有効かどうかで異なる。

- 有効なときは、サーバーが記録しているタブの状態で判定する。WebSocketの再接続中のタブからの保存は、判定しない
- 無効なときは、ページを読み込んだときの内容のハッシュで判定する

保存できなかったときは、次のいずれかの理由と「この画面の変更は保存されていません」というメッセージを、画面に表示する。メッセージは、閉じるか、次の保存が成功するまで残る。

- ページが別の場所で更新されている。「再読み込み」を押すと、最新の内容を開き直せる
- ページが移動または削除されている
- 新しいパスを、別のページが使っている（仮想ファイルツリーで、Front Matterのパスを変えた場合）
- そのほかの理由で保存できなかった（サーバーに接続できないなど）

### ページのパスの変更（仮想ファイルツリー）

保存によってFront Matterのパスが変わると、保存したタブは、画面を再読み込みせずに、URLだけを新しいパスに変更する。ほかのタブには、ページが移動したことを通知する。通知の内容は、エージェントが`page_rename`を実行したときと同じである。

### ループバックアドレス以外で待ち受けるときのトークン

`host`にLANのIPアドレスなどを指定すると、起動するたびにトークンが生成され、アクセスに必要になる。`host`が`localhost`・`127.0.0.1`・`::1`のいずれかであれば、トークンは必要ない。

トークンは、編集画面・`/api/content`・`/api/file`・静的ファイルを含む、アプリ全体に必要である。`agent.enabled: false`のときも同じである。次の2つだけは、トークンがなくても応答する。

- `GET /api/health`
- `GET /api/agent/status`（`protocolVersion`と`version`だけを返す）

起動すると、`http://<host>:<port>/?token=…`というURLが表示される。このURLを一度開くと、`bge_session`というCookieが発行され、以後はそのブラウザからアクセスできる。

同じトークンは、`<configDir>/.burgereditor/agent-token`にも書き込む。`<configDir>`は、読み込んだ設定ファイルのディレクトリである。ファイルのモードは0600で、サーバーの終了時に削除する。**`.burgereditor/`は、必ず`.gitignore`に追加する。**

`mcp-server`でのトークンの扱いは、次のとおりである。

- 同じマシンで動作する`mcp-server`は、このファイルを自動的に読み込むので、設定は必要ない。ただし、`local`を`--config`か`BGE_CONFIG`で起動したときは、`mcp-server`にも同じ設定ファイルを指定する。指定しないと、別のディレクトリのトークンを参照する
- 別のマシンの`mcp-server`から接続するときは、起動時に表示されたURLの`token`の値を、`mcp-server`の環境変数`BGE_AGENT_TOKEN`に設定する。この環境変数は、トークンのファイルよりも優先される

### `Host`ヘッダーと`Origin`ヘッダーの検査（DNSリバインディング対策）

`Host`ヘッダーか`Origin`ヘッダー（ある場合）が、`localhost`・ループバックアドレス・設定した`host`のいずれでもないリクエストは、403で拒否する。この検査はアプリ全体に適用する。ループバックアドレスで待ち受けているときも有効である。

`/ws/editor`への接続は、WebSocketの接続が確立する前に検査する。

- `Host`か`Origin`が許可されていなければ、403で拒否する
- トークンが必要なのに、Cookieも`Authorization: Bearer`ヘッダーもなければ、401で拒否する

### デバッグ

- サーバーのログは、環境変数`DEBUG=@bge:local`を付けて起動すると出力される
- ブラウザのログは、コンソールの`[bge-agent-ws]`と`[bge-agent-link]`の行に出力される。送受信したフレームの全文も出力するときは、コンソールで`localStorage.setItem('bge:debug', '1')`を実行する

`GET /api/agent/events`と`POST /api/agent/invoke`の応答には、ISO 8601形式の`timestamp`が付く。この時刻で、サーバーとブラウザのログを照合できる。

### 状態の監視（`GET /api/agent/events`・`editor_wait_for_event`）

タブの接続・UIの状態・保存・外部での変更などは、イベントとして記録される。種類は後述の表のとおりである。イベントは、ロングポーリングで受け取れる。

HTTPの`GET /api/agent/events?since=&timeoutMs=&types=`と、MCPツールの`editor_wait_for_event({ since, timeoutMs, types })`は、仕様が同じである。

| 引数        | 説明                                                                                                                            |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `since`     | 前回の応答の`nextSince`。省略すると、呼び出した時点より後のイベントだけを待つ（過去のイベントは返さない）                       |
| `timeoutMs` | 待つ時間。デフォルト値は10,000ミリ秒、上限は30,000ミリ秒である。上限を超える値は、30,000ミリ秒として扱う                        |
| `types`     | 受け取るイベントの種類（HTTPではカンマで区切る）。後述の表にない値を指定すると、400（`invalid`、`Unknown event type: …`）を返す |

応答は`{ events, nextSince, timedOut, overflowed }`である（HTTPでは`timestamp`も付く）。`events`の要素は`{ seq, type, at, payload }`である。

- 新しいイベントが発生すると、すぐに応答を返す。`timeoutMs`以内にイベントが発生しなければ、`events: []`と`timedOut: true`を返す
- 次に呼び出すときは、`nextSince`の値を`since`に渡す
- 保持するイベントは、直近の500件だけである。`overflowed: true`は、`since`より後のイベントの一部がすでに破棄されたことを示す。このときは、`editor_state_get`で状態を再取得する
- HTTPの接続を切ると、サーバー側の待機も終了する
- `mcp-server`から使う場合、`local`が`timeoutMs`に5秒を加えた時間以内に応答しないと、`timedOut: true`の空の応答になる

| イベントの種類         | 発生するとき                                                                                                                         | `payload`                     |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------- |
| `session-connected`    | タブが接続した                                                                                                                       | `{ sessionId, page }`         |
| `session-disconnected` | タブの接続が切れた（pingへの応答が途絶えた場合を含む）                                                                               | `{ sessionId, page }`         |
| `ui-state`             | タブからUIの状態を受信した                                                                                                           | `{ sessionId, uiState }`      |
| `ui-idle`              | タブのUIが、操作中から待機中になった（`ui-state`に加えて発生する）                                                                   | `{ sessionId }`               |
| `content-saved`        | エージェント向けツールが、ページの内容をタブかディスクに書き込んだ（`front_matter_set`と、ページの作成・削除などをするツールを除く） | `{ page, appliedTo }`         |
| `content-changed`      | `local`以外（IDEや別のプロセス）がページのファイルを変更したことを検知した                                                           | `{ page }`                    |
| `front-matter-changed` | `front_matter_set`が成功した                                                                                                         | `{ page, appliedTo: 'disk' }` |
| `page-created`         | `page_create`・`page_copy`・`page_concat`のいずれかが成功した                                                                        | `{ to }`                      |
| `page-deleted`         | `page_delete`が成功した                                                                                                              | `{ from }`                    |
| `page-renamed`         | `page_rename`が成功した。仮想ファイルツリーでは、編集画面での保存によってFront Matterのパスが変わったときにも発生する                | `{ from, to }`                |

`content-saved`は、エージェントの操作が成功しなかったときにも発生することがある。ページを開いたタブは、マークアップを正規化し（ブロックになっていないHTMLをブロックで包むなど）、その結果を保存せずに保持していることがある。このとき、ブロックの内容を変更するツールは、次の順に処理する。

1. タブが保持している内容を、ディスクに書き込む
2. `content-saved`（`appliedTo: 'browser'`）を発生させる
3. `stale`エラーを返す

この場合、エージェントの操作は適用されない。このため、操作が成功したかどうかは、`content-saved`ではなく、ツールの応答で判断する。

`content-changed`は、次の2つの方法で検知する。どちらも、サーバーの起動後に、エージェント向けツールで読み書きしたページか、編集画面で保存したページだけが対象である。ブラウザで開いただけのページは、対象にならない。

- エージェントが、タブで開いているページのブロックを変更しようとしたときに、ディスク上の内容を、`local`が最後に読み書きした内容と比較する。`virtualTree.enabled`の値に関係なく有効である
  - `readToken`がディスク上の内容と一致しない場合は、比較する前に`stale`エラーを返すので、`content-changed`は発生しない
- ファイルを監視して、変更をすぐに検知する。`virtualTree.enabled: false`のときだけ有効である

変更を検知すると、そのページを開いているタブを再読み込みする。ただし、ダイアログを開いているタブと、HTMLソースを編集しているタブは、再読み込みしない。編集が終わったときに、[保存の競合](#保存の競合)と同じメッセージを表示する。

ページの作成、削除、名前の変更があると、開いているタブのページツリーを自動的に更新する。タブで開いているページ自体が削除されるか、名前が変更された場合は、画面に通知を表示する。

## Front Matterの編集

HTMLのFront Matter（YAML）は、編集エリアの上にあるパネルで編集できる。値の型を自動的に判定し、型に合った入力欄を表示する。変更は、入力が止まってから500ミリ秒後に自動的に保存する。

| 型                 | 入力欄                   | 例                       |
| ------------------ | ------------------------ | ------------------------ |
| 文字列             | テキストの入力欄         | `title: 'Hello World'`   |
| 数値               | 数値の入力欄             | `order: 1`               |
| 真偽値             | チェックボックス         | `published: true`        |
| 日付、日時         | 日付の入力欄             | `date: 2026-01-06`       |
| 配列、オブジェクト | JSONを書くテキストエリア | `tags: ['blog', 'news']` |

「+ 追加」ボタンを押して、キー名と型を指定すると、新しいフィールドを追加できる。

Front Matterは、YAML 1.2として読み込む。日付と日時は、ファイルに書かれた文字列のまま読み書きする。たとえば`2026-01-15T03:00:00+09:00`は、時刻とオフセットを保ったまま、日付だけを選び直せる。

変更していない値は、ファイルに書かれていた表記のまま保存する（引用符の有無や、`012`・`yes`などの表記を保つ）。ただし、保存すると次の点が変わる。

- 引用符の種類（`'`か`"`）は、プロジェクトのPrettierの設定に合わせて統一される
- コメントは削除される
- `[a, b]`の形の配列は、1行に1要素の形になる
- アンカーとエイリアスは展開される

## ブロックのコピーと貼り付け

ブロックのメニューで「ブロックをコピー」を選び、ブロックを追加するダイアログで「クリップボードから貼り付け」を選ぶと、ブロックを複製できる。

- コピーした内容は、そのタブの中だけで使える。別のタブでは使えず、タブを閉じると失われる
- 貼り付けると、コピーした内容は自動的に削除される。もう一度貼り付けるときは、コピーし直す

## ヘルスチェックAPI

### `GET /api/health`

サーバーが動作しているかどうかを確認するためのエンドポイント。

```json
{
	"status": "ok",
	"timestamp": 1737446400000
}
```

| フィールド  | 型       | 説明                               |
| ----------- | -------- | ---------------------------------- |
| `status`    | `string` | 常に`"ok"`                         |
| `timestamp` | `number` | レスポンスを生成した時刻（ミリ秒） |

### ブラウザによる自動監視

`healthCheck.enabled`が`true`（デフォルト）のとき、編集画面は、`/api/health`を`interval`ミリ秒ごとに呼び出す。`retryCount`回続けて失敗すると、サーバーがオフラインになったと判定する。最初に失敗してからオフラインと判定するまでは、間隔を短くして呼び出す（最長でも`interval`ミリ秒）。

オンラインとオフラインが切り替わると、エディタの要素（`engine.el`）でCustomEventが発火する。`bubbles: false`なので、`document`では受け取れない。

| イベント             | `detail`                | 発火するとき                                         |
| -------------------- | ----------------------- | ---------------------------------------------------- |
| `bge:server-offline` | `{ timestamp: number }` | `retryCount`回続けて失敗し、オフラインと判定したとき |
| `bge:server-online`  | `{ timestamp: number }` | オフラインの状態から復旧したとき                     |

```js
engine.el.addEventListener('bge:server-offline', (e) => {
	console.warn('server down', new Date(e.detail.timestamp));
});
```

## サブパスのAPI

次のサブパスから、関数をインポートできる。

- `@burger-editor/local/get-user-config`
- `@burger-editor/local/create-health-checker`
- `@burger-editor/local/get-candidate-name`
- `@burger-editor/local/upload`

### `getUserConfig(options?): Promise<{ config, configDir, configPath }>`

設定ファイルを読み込み、デフォルト値とマージした設定を返す。`options.configPath`を渡すと、設定ファイルを直接指定できる。

```ts
import { getUserConfig } from '@burger-editor/local/get-user-config';

const { config, configDir } = await getUserConfig();
console.log(config.host, config.port); // 'localhost' 5255
console.log(configDir); // '/path/to/project'
```

| プロパティ   | 型                  | 説明                                                                                |
| ------------ | ------------------- | ----------------------------------------------------------------------------------- |
| `config`     | `LocalServerConfig` | デフォルト値とマージした設定                                                        |
| `configDir`  | `string`            | 設定ファイルがあるディレクトリ。設定ファイルが見つからなければ`process.cwd()`になる |
| `configPath` | `string \| null`    | 読み込んだ設定ファイルの絶対パス。設定ファイルが見つからなければ`null`になる        |

`configDir`は、ループバックアドレス以外で待ち受けるときに、トークンを書き込むディレクトリ（`<configDir>/.burgereditor/agent-token`）を決定するために使う。

### `createHealthChecker(config): HealthMonitor`

サーバーを監視する`HealthMonitor`のインスタンスを作成する。ブラウザで使う。`config`には、`GET /config.json`で取得した設定を渡す。

```ts
import { createHealthChecker } from '@burger-editor/local/create-health-checker';

const config = await fetch('/config.json').then((response) => response.json());
const monitor = createHealthChecker(config);
monitor.start();
console.log(monitor.isOnline); // true
monitor.stop();
```

| メンバー   | 種類     | 説明                                |
| ---------- | -------- | ----------------------------------- |
| `start()`  | メソッド | 監視を開始する                      |
| `stop()`   | メソッド | 監視を停止する                      |
| `isOnline` | ゲッター | 現在オンラインかどうか（`boolean`） |

`createHealthChecker()`では、オンラインとオフラインが切り替わったときのコールバックを指定できない。コールバックが必要なときは、`@burger-editor/core/health`の`HealthMonitor`を直接使い、コンストラクタに`enabled: true`・`checkHealth`（サーバーの応答を確認する関数）・`onOffline`・`onOnline`を渡す（[`@burger-editor/core`のREADME](../core/README.md)を参照）。

### `getCandidateName(name, destDir): Promise<EncodedFileName>`

アップロード先のディレクトリを調べて、次に使うファイル名を`${number}__${string}`の形で返す。

```ts
import {
	getCandidateName,
	type EncodedFileName,
} from '@burger-editor/local/get-candidate-name';

const fileName: EncodedFileName = await getCandidateName('photo.jpg', '/path/to/dest');
// => "12345__<base64>.jpg"
```

| パラメータ | 型       | 説明                           |
| ---------- | -------- | ------------------------------ |
| `name`     | `string` | 元のファイル名（拡張子を含む） |
| `destDir`  | `string` | 保存先のディレクトリの絶対パス |

`EncodedFileName`は、`` `${number}__${string}` ``というテンプレートリテラル型である。`upload()`の最初の引数も同じ型なので、形式の違うファイル名を渡すと型エラーになる。

### `upload(fileName, destDir, file): Promise<UploadResult>`

`getCandidateName()`で取得した名前で、ファイルを保存する。

```ts
import { upload, type UploadResult } from '@burger-editor/local/upload';

const result: UploadResult = await upload(fileName, '/path/to/dest', file);
```

| パラメータ | 型                    | 説明                           |
| ---------- | --------------------- | ------------------------------ |
| `fileName` | `EncodedFileName`     | `getCandidateName()`の戻り値   |
| `destDir`  | `string`              | 保存先のディレクトリの絶対パス |
| `file`     | `File \| ArrayBuffer` | アップロードするデータ         |

`UploadResult`の形は、次のとおりである。

```ts
{
	filePath: string; // 保存先の絶対パス
	fileName: string; // 保存したファイル名
	fileId: number; // ファイルID
	name: string; // デコードした元のファイル名（拡張子を除く）
	size: number; // バイト数
	timestamp: number; // 最終更新日時（ミリ秒）
}
```

## カスタムブロックカタログ

```js
import { defaultCatalog } from '@burger-editor/blocks';

export default {
	documentRoot: './src',
	assetsRoot: './public',
	catalog: {
		...defaultCatalog,
		カスタムカテゴリ: [
			{
				label: '3列カード',
				definition: {
					name: 'three-column-card',
					containerProps: { type: 'grid', columns: 3 },
					items: [
						['image', 'wysiwyg'],
						['image', 'wysiwyg'],
						['image', 'wysiwyg'],
					],
				},
			},
		],
	},
};
```

カスタムアイテムの作り方は、[`@burger-editor/core`のREADME](../core/README.md)を参照。

## 実験的機能

### `experimental.itemOptions.button`

ボタンアイテムの選択肢を、追加、変更、削除できる。対象は次の3つである。

| キー          | 対象                 | デフォルトの選択肢（`value`）                                |
| ------------- | -------------------- | ------------------------------------------------------------ |
| `kinds`       | ボタンの種類         | `primary`・`secondary`・`tertiary`・`text`                   |
| `beforeIcons` | ラベルの前のアイコン | `none`・`arrow-left`                                         |
| `afterIcons`  | ラベルの後のアイコン | `none`・`arrow-right`・`arrow-down`・`external`・`text-file` |

書き方は、3つとも同じである。

- 既存の`value`に新しい`label`を付けて書くと、ラベルを変更できる
- 既存の`value`に`delete: true`を付けると、選択肢を削除できる
- 新しい`value`と`label`を書くと、選択肢を追加できる。`label`がないと、追加されずに無視される

選んだ`value`は、`data-kind`・`data-before-icon`・`data-after-icon`属性にそのまま出力される。追加した`value`の見た目は、プロジェクトのCSSで用意する。

```js
export default {
	// ...
	experimental: {
		itemOptions: {
			button: {
				kinds: [
					{ value: 'primary', label: 'プライマリボタン' }, // 既存のラベルを変更
					{ value: 'tertiary', delete: true }, // 既存の選択肢を削除
					{ value: 'outline', label: 'アウトラインボタン' }, // 新しい選択肢を追加
				],
				beforeIcons: [
					{ value: 'arrow-left', label: '戻る矢印' }, // 既存のラベルを変更
				],
				afterIcons: [
					{ value: 'text-file', delete: true }, // 既存の選択肢を削除
					{ value: 'download', label: 'ダウンロード' }, // 新しい選択肢を追加
				],
			},
		},
	},
};
```

### `experimental.itemOptions.wysiwyg`

`enableTextOnlyMode: true`にすると、WYSIWYGのツールバーで、編集モードを「デザインモード」「テキスト編集モード」「HTMLモード」の3つから選べるようになる。テキスト編集モードでは、HTMLの構造を保ったまま、文言だけを編集できる。

デフォルト（`false`）では「HTML Mode」ボタンだけが表示され、デザインモードとHTMLモードを切り替えられる。

```js
export default {
	// ...
	experimental: {
		itemOptions: {
			wysiwyg: { enableTextOnlyMode: true },
		},
	},
};
```

## 開発者向けの注意

次のファイルは、互換性のために残している再エクスポートである。実装は`@burger-editor/core`か`@burger-editor/file-io`にあるので、修正はそちらで行う。

- `src/helpers/{front-matter,html-detection,no-editable-area-error,edit-content}.ts`
- `src/model/{file-tree,virtual-path-resolver}.ts`

`src/model/get-user-config.ts`は、`@burger-editor/file-io`の`resolveConfig()`を呼び出し、`host`の検査と`configDir`の追加だけを行う。設定の解決を修正するときは、`resolveConfig()`を修正する。

## ライセンス

Dual Licensed under MIT OR Apache-2.0
