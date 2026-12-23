# `@burger-editor/migrator`

BurgerEditorのバージョン間でコンテンツを移行するためのパッケージ。現在は、v3のブロックのHTMLを生成する`createBlock`を提供している。

## インストール

```sh
yarn add @burger-editor/migrator
```

## 関連パッケージ

| パッケージ                              | 関係                                                         | 使い分け                                                       |
| --------------------------------------- | ------------------------------------------------------------ | -------------------------------------------------------------- |
| [`@burger-editor/legacy`](../legacy/)   | v3のブロックテンプレートを定義している。`migrator`が依存する | 単体でも使える。`migrator`と一緒にインストールされる           |
| [`@burger-editor/core`](../core/)       | `migrator`が`itemImport`を使うために依存する                 | 単体でも使える                                                 |
| [`@burger-editor/file-io`](../file-io/) | 生成したHTMLをファイルに書き込むときに併用する               | 移行スクリプトでファイルに書き込む場合は、別にインストールする |

## 使い方

```ts
import { createBlock } from '@burger-editor/migrator/v3';

const html = createBlock('title', [{ titleH2: 'タイトル' }]);
```

`createBlock(blockName, data)`は、v3のブロックテンプレートとアイテムのデータから、v3のブロックのHTML（`data-bgb`属性が付いたHTML）を生成する。`@burger-editor/legacy`にあるv3のテンプレートに、`@burger-editor/core`の`itemImport`でデータを反映する。

### パラメータ

| パラメータ  | 型                                         | 説明                                                                                              |
| ----------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| `blockName` | `@burger-editor/legacy/v3`の`blocks`のキー | v3のブロックテンプレートの名前。キャメルケースで書く（例：`'image-text3'`ではなく`'imageText3'`） |
| `data`      | `readonly ItemData[]`                      | アイテムのデータの配列。テンプレートにあるアイテムと同じ数、同じ順序で並べる                      |

戻り値は、生成したブロックのHTML（`string`）である。存在しない`blockName`を渡すと、`Error('Block <blockName> not found')`をスローする。

### 命名規則

`blockName`は、v3のHTMLテンプレートのファイル名をキャメルケースにしたものである。たとえば、`text-image1.html`は`textImage1`、`image-text3.html`は`imageText3`になる。v3のテンプレートの名前と1対1で対応するので、移行スクリプトでは、v3のテンプレートの名前から`blockName`を決められる。

v4のブロック名（ケバブケース）とは別の名前なので、混同しないように注意する。

## 使用例

### `textImage1`（画像右寄せ、テキストの回り込みなし）

```ts
import { createBlock } from '@burger-editor/migrator/v3';

const html = createBlock('textImage1', [
	{ ckeditor: '<p>テキストコンテンツ</p>' },
	{
		popup: false,
		empty: 0,
		hr: false,
		path: '/images/sample.jpg',
		srcset: '',
		alt: 'サンプル画像',
		width: '',
		height: '',
		caption: '',
	},
]);
```

### `imageText3`（画像3列、テキスト付き）

```ts
import { createBlock } from '@burger-editor/migrator/v3';

const html = createBlock('imageText3', [
	{
		path: '/images/card1.jpg',
		alt: 'カード1',
		popup: false,
		empty: 0,
		hr: false,
		srcset: '',
		width: '',
		height: '',
		caption: '',
	},
	{ ckeditor: '<h3>カード1</h3><p>説明文</p>' },
	{
		path: '/images/card2.jpg',
		alt: 'カード2',
		popup: false,
		empty: 0,
		hr: false,
		srcset: '',
		width: '',
		height: '',
		caption: '',
	},
	{ ckeditor: '<h3>カード2</h3><p>説明文</p>' },
	{
		path: '/images/card3.jpg',
		alt: 'カード3',
		popup: false,
		empty: 0,
		hr: false,
		srcset: '',
		width: '',
		height: '',
		caption: '',
	},
	{ ckeditor: '<h3>カード3</h3><p>説明文</p>' },
]);
```

## 主要な`blockName`

よく使うものを次の表に示す。すべての一覧は、`@burger-editor/legacy/v3`の`blocks`を参照。

| `blockName`  | v3での用途                           |
| ------------ | ------------------------------------ |
| `title`      | 大見出し（h2）                       |
| `wysiwyg`    | リッチテキスト                       |
| `image1`     | 画像1列                              |
| `textImage1` | 画像右寄せ（テキストの回り込みなし） |
| `imageText3` | 画像3列（テキスト付き）              |
| `button`     | ボタン                               |

## 対応バージョン

- v3：ブロックのHTMLの生成に対応している。v3のページをv4のブロックに変換する機能はない
- 将来のバージョン間の移行：計画中

## ライセンス

Dual Licensed under MIT OR Apache-2.0
