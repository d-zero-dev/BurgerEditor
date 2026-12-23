# `@burger-editor/custom-element`

[![npm version](https://badge.fury.io/js/@burger-editor%2Fcustom-element.svg)](https://badge.fury.io/js/@burger-editor%2Fcustom-element)

TipTapベースのWYSIWYGエディタを、Web Components（`<bge-wysiwyg-editor>`要素）として提供する。`@burger-editor/blocks`の`wysiwyg`アイテムの編集UIに使われている。

## インストール

```sh
yarn add @burger-editor/custom-element
```

## 関連パッケージ

| パッケージ                            | 関係                                                                        | 使い分け                                                         |
| ------------------------------------- | --------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| [`@burger-editor/client`](../client/) | この要素を内部で使う編集UI                                                  | 通常はこちらを使う                                               |
| [`@burger-editor/blocks`](../blocks/) | `wysiwyg`アイテムの編集UIが、`client`のコンポーネントを通してこの要素を使う | リッチテキストの編集UIだけが必要なら、このパッケージだけで足りる |

## 使い方

```ts
import { defineBgeWysiwygEditorElement } from '@burger-editor/custom-element';

defineBgeWysiwygEditorElement();
```

```html
<bge-wysiwyg-editor
	name="my-editor"
	item-name="wysiwyg"
	commands="bold,italic,underline,link,blockquote,bullet-list,ordered-list,h3,h4,h5,h6">
</bge-wysiwyg-editor>
```

```ts
const editor = document.querySelector('bge-wysiwyg-editor') as BgeWysiwygEditorElement;
editor.value; // 現在の内容を取得する（読み取り専用）
editor.innerHTML = '<p>新しい内容</p>'; // 内容を設定する（TipTapにも反映される）
editor.editor.chain().focus().toggleBold().run(); // TipTapを直接操作する
```

## 属性とプロパティ

### `commands`属性

ツールバーに表示するコマンドを、カンマ区切りで指定する。主な値は次のとおり。すべての値は、[`docs/API.md`](./docs/API.md#使用可能なコマンド)を参照。

| 値                            | 機能                           |
| ----------------------------- | ------------------------------ |
| `bold`                        | 太字                           |
| `italic`                      | 斜体                           |
| `underline`                   | 下線                           |
| `link`                        | リンクの挿入                   |
| `blockquote`                  | 引用                           |
| `bullet-list`                 | 箇条書き                       |
| `ordered-list`                | 番号付きリスト                 |
| `list-indent`・`list-outdent` | リスト項目の字下げと、その解除 |
| `h3`・`h4`・`h5`・`h6`        | 見出しレベルの切り替え         |

書式ボタンは、指定したものだけを表示する。モードを切り替えるUIは、指定に関係なく常に表示する。ボタンの並び順は固定で、指定した順序は影響しない。矢印キーでの移動も、この並び順に従う。

### `value`プロパティ

- 現在の内容を、HTMLの文字列で返す（読み取り専用）。デザインモードでは、TipTapの`editor.getHTML()`の結果から空の段落（`<p></p>`）を取り除いた値を返す。HTMLモードでは、テキストエリアの値をそのまま返す
- 内容を書き換えるときは、`innerHTML`に代入する。この要素は`innerHTML`のセッターを独自に定義していて、代入した値をエディタの内容に反映する

### `name`属性と`item-name`属性

- `name`：複数のエディタを区別するための識別子
- `item-name`：アイテムの名前（通常は`wysiwyg`）。編集領域のルート要素の`data-bgi`属性に設定するので、`[data-bgi='wysiwyg']`を対象にしたCSSが、編集中の内容にも適用される

## イベント

### `bge:structure-change`

HTMLモードの内容に、デザインモードで表示できない構造が含まれるかどうか（`hasStructureChange`）が変化したときに発火する`CustomEvent`。デザインモードに切り替えるUIの有効・無効を、この値に合わせて変更するために使う。

```ts
wysiwyg.addEventListener('bge:structure-change', (event) => {
	// detail: { hasStructureChange: boolean }
	designModeButton.disabled = event.detail.hasStructureChange;
});
```

発火するタイミングの詳細は、[`docs/EVENTS.md`](./docs/EVENTS.md)を参照。

### `transaction`

TipTapのトランザクションごとに発火するイベント。書式ボタン（太字、斜体など）の押下状態の更新に使う。

`event.detail.state`には、ノードとマークごとの`{ active, disabled }`が格納される。これはツールバー向けの状態で、TipTapの`EditorState`とは異なる。

## スタイル

HTMLモードの内容に、デザインモードで表示できない構造が含まれるとき、`<bge-wysiwyg>`は、テキストエリアの下に補足のメッセージを表示する。エラーではなく状態の説明なので、デフォルトではグレー系の中立的な色で表示する。色は、次のCSSカスタムプロパティで変更できる。

| プロパティ                      | デフォルト値                       |
| ------------------------------- | ---------------------------------- |
| `--bge-notice-background-color` | `#f4f5f7`                          |
| `--bge-notice-border-color`     | `var(--bge-border-color, #d6d8de)` |
| `--bge-notice-text-color`       | `#4a4f5c`                          |

```css
bge-wysiwyg {
	--bge-notice-background-color: #fffbe6;
}
```

## ドキュメント

- [`docs/API.md`](./docs/API.md)：プロパティ、メソッド、属性の仕様
- [`docs/EVENTS.md`](./docs/EVENTS.md)：`transaction`と`bge:structure-change`の仕様
- [`docs/CUSTOMIZATION.md`](./docs/CUSTOMIZATION.md)：UIを拡張する方法（UI要素とイベントの対応、初期化パターン）と、よくある間違い
- [`.claude/skills/tiptap-extension/SKILL.md`](https://github.com/d-zero-dev/BurgerEditor/blob/dev/.claude/skills/tiptap-extension/SKILL.md)：組み込みのTipTap拡張とツールバーボタンを、このパッケージに追加する手順（コントリビューター向け）

## 実験的機能

`experimental.textOnlyMode`を有効にすると、次の3つのモードを切り替えられる。

| モードの値    | 名称               | 概要                                           |
| ------------- | ------------------ | ---------------------------------------------- |
| `'wysiwyg'`   | デザインモード     | TipTapのエディタで、リッチテキストを編集する   |
| `'text-only'` | テキスト編集モード | HTMLの構造を保ったまま、テキストだけを編集する |
| `'html'`      | HTMLモード         | HTMLのソースコードを直接編集する               |

```ts
defineBgeWysiwygEditorElement({
	experimental: { textOnlyMode: true },
});
```

## ブラウザサポート

ツールバーはInvoker Commands API（`command`属性と`commandfor`属性）を使うので、このAPIに対応したブラウザが必要である。ポリフィルは含まれていない。対応状況は、[Can I use](https://caniuse.com/mdn-api_commandevent)を参照。

ツールバーのボタンの間を矢印キーで移動する機能は、[`focusgroup`属性](https://open-ui.org/components/scoped-focusgroup.explainer/)（Chrome 150以降）で実現している。未対応のブラウザでは、Tabキーでボタンを1つずつ移動する。

## ライセンス

Dual Licensed under MIT OR Apache-2.0
