# `@burger-editor/client`

[![npm version](https://badge.fury.io/js/@burger-editor%2Fclient.svg)](https://badge.fury.io/js/@burger-editor%2Fclient)

BurgerEditorをブラウザのDOMに組み込むためのUIパッケージ。Reactで実装した編集UI（ブロックメニュー、各種ダイアログ、アイテムエディタ）と、`@burger-editor/core`のエディタエンジンを組み合わせ、1つのファクトリ関数で提供する。

アイテムの`Editor`を含むすべてのコンポーネントは、エンジンをpropsで受け取らず、`useEngine()`（`EngineContext`）で取得する。アイテムエディタ用のフォームコンポーネントとフックは、`@burger-editor/client/ui`で公開している。

## インストール

```sh
yarn add @burger-editor/client @burger-editor/core @burger-editor/blocks react@19.3.1 react-dom@19.3.1
```

`react`と`react-dom`はpeerDependenciesなので、利用側でインストールする（`client`はReactを同梱しない）。アプリのバンドルには、Reactが1つだけ含まれるようにする。

標準アイテムを使う場合、`items`は`@burger-editor/blocks/editor`からインポートする（`@burger-editor/blocks`のメインのエントリーポイントは、`Editor`を含まない）。

## 対応ブラウザ

このパッケージの編集UIは、Chromeの最新の安定版だけを対象にしている。

タブ（`Tabs`）の矢印キーとHome、Endによる移動には、[`focusgroup`属性](https://open-ui.org/components/scoped-focusgroup.explainer/)（Chrome 150以降）を使っている。未対応のブラウザでは、Tabキーでタブを1つずつ移動し、EnterキーかSpaceキーを押して選択する。

ブロックを挿入するときの展開アニメーションには、[`interpolate-size`プロパティ](https://developer.mozilla.org/docs/Web/CSS/Reference/Properties/interpolate-size)（Chrome 129以降）を使っている。未対応のブラウザでは、高さが滑らかに変化せず、少し遅れて一度に表示される。挿入の結果は変わらない。

## 関連パッケージ

| パッケージ                    | 関係           | 使い分け                                                                             |
| ----------------------------- | -------------- | ------------------------------------------------------------------------------------ |
| `@burger-editor/core`         | 依存先         | エディタエンジンと、ブロックのHTML構造の仕様。ブラウザ以外で使うなら`core`だけでよい |
| `@burger-editor/migrator`     | 依存先         | バージョン間の移行。`client`から`Migrator`クラスを再エクスポートしている             |
| `@burger-editor/frozen-patty` | 間接的な依存先 | `core`がHTMLとJSONの相互変換に使う。直接使う必要はない                               |
| `@burger-editor/blocks`       | 依存元         | 標準のブロックとアイテム。独自のカタログだけを使うなら不要                           |

ブラウザに編集UIを組み込むなら`client`を使う。Node.jsだけでレンダリングするときなど、ブラウザ以外の環境では`core`を直接使う。

## 使い方

```ts
import { createBurgerEditorClient } from '@burger-editor/client';

const { engine } = await createBurgerEditorClient({
	root: '#editor',
	config: {
		classList: ['content'],
		stylesheets: [{ path: '/styles/main.css' }],
		sampleImagePath: '/images/sample.jpg',
		sampleFilePath: '/files/sample.pdf',
		googleMapsApiKey: null,
	},
	items, // 使用するアイテムの定義
	catalog, // ブロックカタログ
	generalCSS, // ブロック共通のCSS
	initialContents: '<div data-bge-name="..." ...></div>',
});
```

引数の型は、`BurgerEditorEngineOptions`から`view`を除いたものである。`view`（`BurgerEditorView`）には`client`がReactの実装を設定するので、利用側では指定しない。

エンジンを操作するコマンドの登録（`registerEngineCommands`）と、`engine.uiState`に応じたダイアログの描画も、`client`が実行する。

## `createBurgerEditorClient`のオプション

### 必須のオプション

| キー              | 型                                           | 説明                                          |
| ----------------- | -------------------------------------------- | --------------------------------------------- |
| `root`            | `string \| HTMLElement`                      | エディタを配置する要素、またはそのCSSセレクタ |
| `config`          | `Config`                                     | エディタの設定（後述）                        |
| `items`           | `Record<string, ItemSeed>`                   | 使用するアイテムの定義                        |
| `catalog`         | `BlockCatalog`                               | ブロックカタログの定義                        |
| `generalCSS`      | `string`                                     | ブロック共通のCSS                             |
| `initialContents` | `string \| { main: string; draft?: string }` | 初期コンテンツのHTML                          |

### 省略できるオプション

| キー                | 型                                                        | 説明                                                                                 |
| ------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `viewAreaClassList` | `readonly string[]`                                       | 編集エリアを囲む要素に付けるCSSクラス                                                |
| `blocks`            | `Record<string, BlockDefinition>`                         | 現在は使われていない。カスタムブロックは`catalog`で定義する                          |
| `storageKey`        | `{ blockClipboard?: string }`                             | `sessionStorage`のキー。`blockClipboard`は、ブロックのコピーと貼り付けに使う（後述） |
| `onUpdated`         | `(main: string, draft?: string) => void \| Promise<void>` | コンテンツが更新されたときに呼び出すコールバック                                     |
| `fileIO`            | `FileAPI`                                                 | ファイルの一覧、アップロード、削除の実装（後述）                                     |
| `healthCheck`       | `{ enabled?, interval?, retryCount?, checkHealth? }`      | サーバーへの接続を確認する設定                                                       |

### `config`のキー

| キー               | 型                                            | 説明                                                                                                                                                      |
| ------------------ | --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `classList`        | `readonly string[]`                           | 編集エリアのルート要素に付けるCSSクラス                                                                                                                   |
| `stylesheets`      | `readonly { path: string; layer?: string }[]` | 編集エリアに読み込むスタイルシート。`layer`には`core`の`CSS_LAYER`の値を指定できる                                                                        |
| `sampleImagePath`  | `string`                                      | サンプル画像のパス                                                                                                                                        |
| `sampleFilePath`   | `string`                                      | サンプルファイルのパス                                                                                                                                    |
| `googleMapsApiKey` | `string \| null`                              | Google MapsのAPIキー。マップを使わない場合は`null`                                                                                                        |
| `mediaQueries`     | `readonly string[]`（省略可）                 | 画像2以降のメディアクエリーの候補。先頭がデフォルト値になる。正規化の規則と省略時の値は、[`@burger-editor/core`のREADME](../core/README.md#config)を参照  |
| `itemOptions`      | `object`（省略可）                            | アイテムごとのオプション。`carousel.patterns`に、カルーセルのパターンの選択肢と、パターンごとに編集できる項目（`useProps`）を指定する。`module`は渡さない |
| `experimental`     | `object`（省略可）                            | 実験的な機能の設定                                                                                                                                        |

## その他のエクスポート

| 名前                          | 種別   | 説明                                                                                                                                                     |
| ----------------------------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `attachDraftSwitcher(engine)` | 関数   | 本稿と下書きを切り替えるUIを表示する。自動では表示されないので、必要なときに呼び出す。下書きがないとき（`engine.hasDraft()`が`false`のとき）は何もしない |
| `version`                     | 定数   | パッケージのバージョンを表す文字列                                                                                                                       |
| `Migrator`                    | クラス | `@burger-editor/migrator`の`Migrator`を再エクスポートしたもの（現在は空のクラス）                                                                        |
| `getConfig()`                 | 関数   | 非推奨（後述）                                                                                                                                           |

### `getConfig()`が非推奨である理由

`getConfig()`の戻り値の型は、`core`の`Config`に固定されている。一方、設定の構造はプラットフォームごとに異なる。そのため、型と実際の値が一致しない場合があり、実行時エラーの原因になる。

代わりに、`engine.config`を参照する。`createBurgerEditorClient()`に渡した設定がそのまま格納されているので、型と値が一致する。

```ts
const { engine } = await createBurgerEditorClient({/* ... */});
// 推奨：engineから参照する
const stylesheets = engine.config.stylesheets;
```

## `FileAPI`の実装例

ファイルの一覧、アップロード、削除の機能を使うには、`FileAPI`を実装したオブジェクトを`fileIO`に渡す。メソッドはすべて省略できる。渡したメソッドに対応する機能だけが動作する。

```ts
import type { FileAPI } from '@burger-editor/core';

const fileIO: FileAPI = {
	async getFileList(fileType, options) {
		const res = await fetch(`/api/files/${fileType}?page=${options.page}`);
		return res.json();
	},
	async postFile(fileType, file, progress) {
		const formData = new FormData();
		formData.append('file', file);
		const res = await fetch(`/api/files/${fileType}`, { method: 'POST', body: formData });
		return res.json();
	},
	async deleteFile(fileType, url) {
		const res = await fetch(`/api/files/${fileType}`, {
			method: 'DELETE',
			body: JSON.stringify({ url }),
		});
		return res.json();
	},
};
```

## ブロックのコピーと貼り付け

ブロックのコピーと貼り付けには、`sessionStorage`を使う。コピーしたデータは、貼り付けるか、タブを閉じると削除される。

| 項目     | 内容                                                                     |
| -------- | ------------------------------------------------------------------------ |
| 保存形式 | JSON（`BlockData`）                                                      |
| 保存先   | `sessionStorage`                                                         |
| 有効期限 | ブラウザのタブを閉じるまで                                               |
| キー     | `engine.storageKey.blockClipboard`（デフォルト値は`'bge-copied-block'`） |

キーを変更するには、`storageKey.blockClipboard`を指定する。

```ts
await createBurgerEditorClient({
	// ...
	storageKey: {
		blockClipboard: 'my-custom-clipboard-key',
	},
});
```

デフォルトのキーのまま複数のエディタを配置すると、クリップボードは共有される（一方でコピーしたブロックを、もう一方に貼り付けられる）。分けたい場合だけ、エンジンごとに異なるキーを指定する。

## 複数のエディタの配置

1つのdocumentで、`createBurgerEditorClient()`を複数回呼び出せる。`root`には、呼び出しごとに別の要素か、別の要素に一致するセレクタを渡す。同じセレクタを渡すと、どちらのエディタも同じ要素を使うことになる。

```ts
const editorA = await createBurgerEditorClient({ root: document.querySelector('#editor-a')!, ... });
const editorB = await createBurgerEditorClient({ root: document.querySelector('#editor-b')!, ... });
```

`attachDraftSwitcher(engine)`は、エンジンごとに呼び出す。コマンドバス（`commandfor`で指定する要素）のIDはエンジンごとに異なるので、一方のツールバーの操作が、もう一方のエンジンに影響することはない。

WYSIWYG（`bge-wysiwyg-editor`）の`classList`と`experimental.itemOptions.wysiwyg.enableTextOnlyMode`は、document単位で共有される（詳細は、`@burger-editor/custom-element`の`defineBgeWysiwygEditorElement`のJSDocを参照）。

## ライセンス

Dual Licensed under MIT OR Apache-2.0
