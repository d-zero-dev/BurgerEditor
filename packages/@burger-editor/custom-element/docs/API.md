# APIリファレンス

`<bge-wysiwyg-editor>`要素のAPI仕様です。

## プロパティ

### `editor`（読み取り専用）

TipTapの`Editor`インスタンスです。TipTapのAPIを直接呼び出すときに使います。

```typescript
const editorElement = document.querySelector(
	'bge-wysiwyg-editor',
) as BgeWysiwygEditorElement;

// TipTapのAPIを直接呼び出す
editorElement.editor.chain().focus().toggleBold().run();
```

### `contentCss`

WYSIWYGの編集領域に適用するCSSです。公開ページと同じ見た目で編集するために使います。

- 属性ではなくプロパティです。React 19では、JSXのpropとしてそのまま渡せます
- 要素を文書に接続する前に設定してもかまいません。内側の`<bge-wysiwyg>`が生成された時点で適用されます
- 代入する値の型は`string`、読み取る値の型は`string | null`です。一度も代入していない場合は`null`になります

```typescript
editorElement.contentCss = 'p { line-height: 1.8; }';
```

### `name`（読み取り専用）

エディタの識別子（`name`属性の値）です。型は`string`です。

```typescript
console.log(editorElement.name); // "my-editor"
```

### `value`（読み取り専用）

現在の内容を表すHTMLです。型は`string`です。

```typescript
const html = editorElement.value;
console.log(html); // "<p>Hello World</p>"
```

### `innerHTML`（セッター）

エディタの内容を設定します。型は`string`です。

```typescript
editorElement.innerHTML = '<p>新しい内容</p>';
```

### `mode`（読み取り専用）

現在のモードです。型は`'wysiwyg' | 'html' | 'text-only'`です。

- `'wysiwyg'`：デザインモード。TipTapのエディタで、リッチテキストを編集します
- `'html'`：HTMLモード。HTMLのソースコードを直接編集します
- `'text-only'`：テキスト編集モード。HTMLの構造を保ったまま、テキストだけを編集します

```typescript
console.log(editorElement.mode); // 'wysiwyg', 'html', or 'text-only'
```

## メソッド

### `setStyle(css: string)`

エディタの編集領域にCSSを適用します。引数の`css`に、適用するCSSを文字列で渡します。

```typescript
editorElement.setStyle('p { color: red; }');
```

### `syncWysiwygToTextarea()`

デザインモードの内容を、テキストエリアに同期します。通常は自動で同期されるので、手動で同期する必要があるときだけ使います。

```typescript
editorElement.syncWysiwygToTextarea();
```

## 属性

### `name`

エディタの識別子です。型は`string`です。省略すると、空文字列になります。

```html
<bge-wysiwyg-editor name="my-editor" ...></bge-wysiwyg-editor>
```

### `item-name`

アイテムの名前（通常は`"wysiwyg"`）です。型は`string`です。

```html
<bge-wysiwyg-editor item-name="wysiwyg" ...></bge-wysiwyg-editor>
```

### `commands`

ツールバーに表示するコマンドのリストです。型は`string`で、コマンドをカンマで区切ります。省略すると、`BgeWysiwygEditorElement.defaultCommands`を使います。

```html
<bge-wysiwyg-editor
	commands="bold,italic,underline,strikethrough,link,blockquote,bullet-list,ordered-list,h3,h4,h5,h6"
	...></bge-wysiwyg-editor>
```

#### 使用可能なコマンド

| 種類         | コマンド                           | 機能                                                                                         |
| ------------ | ---------------------------------- | -------------------------------------------------------------------------------------------- |
| テキスト装飾 | `bold`                             | 太字                                                                                         |
| テキスト装飾 | `italic`                           | 斜体                                                                                         |
| テキスト装飾 | `underline`                        | 下線                                                                                         |
| テキスト装飾 | `strikethrough`                    | 取り消し線                                                                                   |
| テキスト装飾 | `code`                             | インラインコード                                                                             |
| テキスト装飾 | `subscript`                        | 下付き文字                                                                                   |
| テキスト装飾 | `superscript`                      | 上付き文字                                                                                   |
| リンク       | `link`                             | ハイパーリンク                                                                               |
| リンク       | `button-like-link`                 | ボタン風リンク                                                                               |
| ブロック要素 | `blockquote`                       | 引用ブロック                                                                                 |
| ブロック要素 | `note`                             | ノートブロック                                                                               |
| ブロック要素 | `flex-box`                         | フレックスボックス                                                                           |
| リスト       | `bullet-list`                      | 箇条書きリスト                                                                               |
| リスト       | `ordered-list`                     | 番号付きリスト                                                                               |
| リスト       | `list-indent`                      | リスト項目の字下げ（`Mod-]`でも実行できます）                                                |
| リスト       | `list-outdent`                     | リスト項目の字下げの解除（1段階ずつ。`Mod-[`でも実行できます）。最上位の項目では何もしません |
| 見出し       | `h1`・`h2`・`h3`・`h4`・`h5`・`h6` | 見出しレベル1〜6                                                                             |
| 段落の配置   | `align-start`                      | 左寄せ                                                                                       |
| 段落の配置   | `align-center`                     | 中央寄せ                                                                                     |
| 段落の配置   | `align-end`                        | 右寄せ                                                                                       |

## キーボード操作

ツールバーは`role="toolbar"`で、「書式」という名前が付いています。[`focusgroup`](https://open-ui.org/components/scoped-focusgroup.explainer/)属性によって、ツールバー全体が1つのタブストップになります。`focusgroup`に未対応のブラウザ（Chrome 150より前など）では、矢印キーで移動できず、ボタンごとにタブストップになります。

- 左右の矢印キーで、前後のボタンに移動します（上下の矢印キーでは移動しません）。`disabled`のボタンはスキップします。端のボタンから反対側の端には移動しません
- Homeキーで最初のボタンに、Endキーで最後のボタンに移動します
- Tabキーを押すと、ほかのボタンには移動せず、編集領域に移動します。Shift+Tabでツールバーに戻ると、最後にフォーカスしていたボタンに移動します
- `experimental.textOnlyMode`で表示されるモード切り替えのセレクトボックスには、矢印キーでは移動できません。Tabキーを押すと、ボタン、セレクトボックス、編集領域の順に移動します

リストの中でTabキーかShift+Tabを押すと、ブラウザの標準の動作どおり、フォーカスが前後の要素に移動します。リストの内容は変わりません。キーボードだけで操作する利用者が、エディタから出られなくなるのを防ぐためです。リスト項目の字下げと、その解除には、次のどちらかを使います。

- `Mod-]`（字下げ）と`Mod-[`（字下げの解除）。`Mod`は、macOSではCommandキー、それ以外ではCtrlキーです
- ツールバーの`list-indent`と`list-outdent`のボタン

最上位の項目で字下げを解除しようとしても、何も起きません（リストの外には出ません）。リストを解除するには、箇条書きか番号付きリストのボタンを使います。表のセルの中でTabキーを押すと、次のセルに移動します。

## 使用例

```typescript
import {
	defineBgeWysiwygEditorElement,
	BgeWysiwygEditorElement,
} from '@burger-editor/custom-element';

// カスタム要素を定義する
defineBgeWysiwygEditorElement();

// 要素を取得する
const editor = document.querySelector('bge-wysiwyg-editor') as BgeWysiwygEditorElement;

// TipTapのAPIを直接呼び出す
editor.editor.chain().focus().toggleBold().run();

// 現在の内容を取得する
console.log(editor.value);

// 現在のモードを確認する
console.log(editor.mode); // 'wysiwyg', 'html', or 'text-only'

// 内容を設定する
editor.innerHTML = '<p>新しい内容</p>';

// CSSを適用する
editor.setStyle('p { color: red; }');

// 手動で同期する（通常は自動で同期される）
editor.syncWysiwygToTextarea();
```

## TypeScriptの型定義

```typescript
interface BgeWysiwygEditorElement extends HTMLElement {
	// プロパティ
	readonly editor: Editor;
	readonly name: string;
	readonly value: string;
	readonly mode: 'wysiwyg' | 'html' | 'text-only';
	get contentCss(): string | null;
	set contentCss(css: string);
	innerHTML: string;

	// メソッド
	setStyle(css: string): void;
	syncWysiwygToTextarea(): void;
}
```

## 関連ドキュメント

- [カスタムイベント](./EVENTS.md)：イベントの仕様と、発火するタイミング
- [UIのカスタマイズ](./CUSTOMIZATION.md)：UIを拡張する方法
