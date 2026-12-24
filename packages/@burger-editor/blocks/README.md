# `@burger-editor/blocks`

BurgerEditorの標準ブロックと標準アイテムを提供するカタログパッケージ。

ブロック構造の仕様は[`@burger-editor/core`](../core/)が定義する。このパッケージは、その仕様に沿った、すぐに使えるカタログを提供する。

## インストール

```sh
yarn add @burger-editor/blocks
```

## 使い方

エントリーポイントは2つある。

| エントリーポイント             | 内容                                                                                                                                                                  | 実行環境             | React |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- | ----- |
| `@burger-editor/blocks`        | `items`（`Editor`なしの定義）・`defaultCatalog`・`legacyCatalog`・`generalCSS`・`resolveCarouselPatterns`・`BUILT_IN_CAROUSEL_PATTERNS`・`CarouselPatternConfigError` | Node.jsとブラウザ    | 不要  |
| `@burger-editor/blocks/editor` | `items`（`Editor`付き）                                                                                                                                               | ブラウザ（編集UI用） | 必要  |

### Node.js・設定ファイル（`burgereditor.config.js`など）

```ts
import { items, defaultCatalog } from '@burger-editor/blocks';

const wysiwygItem = items.wysiwyg;
const catalog = defaultCatalog;
```

`resolveCarouselPatterns()`は、設定の`itemOptions.carousel.patterns`（[`@burger-editor/runtime`の`docs/carousel-patterns.md`](../runtime/docs/carousel-patterns.md#設定)を参照）を、エディタが使う形（`name`・`label`・`useProps`）に解決する。省略した場合は、組み込みのパターンを返す。空の配列などの使えない設定では、`CarouselPatternConfigError`をスローする。DOMにもNode.jsにも依存しない。

```ts
import { resolveCarouselPatterns } from '@burger-editor/blocks';

const { patterns, defaultPattern } = resolveCarouselPatterns([
	{ name: 'cards', label: 'カード', module: './cards.js', useProps: ['slidesPerView'] },
	'native',
]);
// defaultPattern === 'cards'
```

### ブラウザの編集UI

`@burger-editor/client`の`createBurgerEditorClient`に渡す`items`には、`Editor`を含む`@burger-editor/blocks/editor`のものを使う。

```ts
import { generalCSS } from '@burger-editor/blocks';
import { items } from '@burger-editor/blocks/editor';
```

`@burger-editor/blocks/editor`には`react`と`react-dom`（どちらも`^19.3.1`）が必要。`peerDependencies`に任意（optional）の依存関係として宣言しているので、利用側でインストールし、アプリのバンドルにReactが1つだけ含まれるようにする。メインのエントリーポイントにReactは必要ない。

## 関連パッケージ

| パッケージ                            | 関係                                                                | 使い分け                                                                                           |
| ------------------------------------- | ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| [`@burger-editor/core`](../core/)     | ブロックとアイテムの仕様を定義                                      | 仕様や`createItem`を直接使うなら、`core`も必要                                                     |
| [`@burger-editor/css`](../css/)       | `blocks`のCSSを1ファイルに統合した配布パッケージ                    | 表示専用のサイトなら`css`だけで足りる（`blocks`は不要）                                            |
| [`@burger-editor/client`](../client/) | 編集UI。標準アイテムを使う場合は、`blocks`の`items`とカタログを渡す | 編集UIを組み込むなら、`blocks`も一緒にインストールする（`client`の依存関係に`blocks`は含まれない） |
| [`@burger-editor/local`](../local/)   | ローカルCMSサーバー                                                 | ローカルCMSとして使うなら、`blocks`は`local`の依存関係としてインストールされる                     |

## 標準アイテム

`items`から個別に取り出すか、`defaultCatalog`を通じてブロックの構成要素として使う。実装は`src/items/*`を参照。

| キー            | 用途                                                                                                                          |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `button`        | ボタン                                                                                                                        |
| `carousel`      | カルーセル（複数のスライド画像）                                                                                              |
| `details`       | 折りたたみ要素                                                                                                                |
| `download-file` | ダウンロードファイル                                                                                                          |
| `google-maps`   | Google Maps埋め込み                                                                                                           |
| `hr`            | 水平線                                                                                                                        |
| `image`         | 画像                                                                                                                          |
| `import`        | ほかのファイルのHTMLを読み込むインポートブロック用（`@burger-editor/local`の設定`enableImportBlock`で有効と無効を切り替える） |
| `table`         | テーブル                                                                                                                      |
| `title-h2`      | 大見出し（h2）                                                                                                                |
| `title-h3`      | 中見出し（h3）                                                                                                                |
| `wysiwyg`       | リッチテキストエディタ                                                                                                        |
| `youtube`       | YouTube動画埋め込み                                                                                                           |

### `carousel`の設定と保存形式

各スライドの項目は`image`アイテムと同じで、画像も`image`と同じ`<picture>`のリストになる。保存データでは、画像の値が配列の配列（スライドごとの配列の中に、画像ごとの値が並ぶ形）になる。

全体の設定（パターン・自動再生・ループ・移動枚数・アクセシブルな名前）は、ラッパーの`data-bge-*`属性として保存する。設定の名前は`@burger-editor/core`の`CarouselProps`と同じ。

- パターン名は、保存のたびに必ず記録する。空の場合は、設定の先頭のパターン名を記録する
- エディタは、選んだパターンの`useProps`に含まれる項目だけを表示する。含まれない項目の扱いは、[`@burger-editor/runtime`の`docs/carousel-patterns.md`](../runtime/docs/carousel-patterns.md#usepropsにない設定)を参照
- 未登録のパターンで保存されたカルーセルを開くと、エディタは、その名前に「（未登録）」を付けた一時的な選択肢と警告を表示する。このとき、設定の項目は表示しない。別のパターンを選ぶと、一時的な選択肢は表示されなくなる

表示枚数だけは、CSSの計算に使えるように、ラッパーの`style`の`--per-view`として保存する。プロジェクトのCSSでは、画面幅ごとの上限を`--bge-carousel-max-per-view`で指定できる。このパッケージのCSSは、この2つから実際の表示枚数`--bge-carousel-per-view`を計算する。詳細は[`@burger-editor/css`の`docs/carousel.md`](../css/docs/carousel.md)を参照。

同梱のCSSだけで、スライドが横に並び、1枚ずつスナップしてスクロールする。公開ページでの動作はカルーセルのパターンで決まり、[`@burger-editor/runtime`](../runtime/README.md)が初期化する。

### `image`と`carousel`の必須入力

`image`と`carousel`では、リンクやボタンの名前と、スライド（ドット）の名前に、編集者が入力した文字を使う。そのため、次の入力を必須とする。

- リンク先URLかポップアップを設定した`image`には、代替テキスト（alt）が必要。`alt=""`は装飾的な画像を意味し、リンクやボタンの名前にならない
- `carousel`の各スライドには、キャプションか代替テキストのどちらかが必要。リンクかポップアップを設定したスライドには、代替テキストが必要

入力が足りない場合は、保存を拒否して理由を表示する。編集画面では「決定」を押したときに検査する。エージェントの書き込み（`item_update`・`block_insert`・`block_replace`・`page_create`・`page_update`）では、編集画面と同じ理由を含む`invalid`エラーを返す。

検査の対象は次のとおり。

- 保存済みのHTMLは、開いただけでは検査も変更もしない。そのアイテムを編集して「決定」を押すときに、名前の入力が必要になる
- エージェントの書き込みでは、書き込んだアイテムだけを検査する。ほかのブロックに名前のないアイテムがあっても、書き込みは拒否しない
  - ブロックの挿入と置き換えでは、書き込んだブロックのすべてのアイテムを検査する
  - `item_update`では、更新後のアイテム全体を検査する。保存済みのアイテムに名前がなければ、関係のないキーだけの更新でも拒否する

`image`と`carousel`の`normalizeItemData`は、保存する前に`node`・`command`・`target`を次の規則で正規化する。

- `node: "button"`と`command: "show-modal"`の両方がある画像だけがポップアップになる。`node`が`div`の画像に`command`だけを指定しても、ポップアップにはならない
- リンクになるかどうかは、`href`で決まる

## デフォルトカタログ

`defaultCatalog`のカテゴリは次のとおり。実装は`src/catalogs/*`を参照。

### 見出し

| ラベル   | ブロック名 | 使用アイテム |
| -------- | ---------- | ------------ |
| 大見出し | `h2`       | `title-h2`   |
| 中見出し | `h3`       | `title-h3`   |

### 基本ブロック

| ラベル     | ブロック名   | 使用アイテム |
| ---------- | ------------ | ------------ |
| テキスト   | `wysiwyg`    | `wysiwyg`    |
| 画像       | `image`      | `image`      |
| カルーセル | `carousel`   | `carousel`   |
| 折りたたみ | `disclosure` | `details`    |
| テーブル   | `table`      | `table`      |
| YouTube    | `youtube`    | `youtube`    |

### カード

| ラベル                 | ブロック名        | 構成                                                     |
| ---------------------- | ----------------- | -------------------------------------------------------- |
| 画像 + テキスト        | `image-text`      | `image`と`wysiwyg`の組を3列のグリッドに並べる            |
| テキスト+画像+テキスト | `text-image-text` | `wysiwyg`・`image`・`wysiwyg`の組を3列のグリッドに並べる |

### 画像+テキスト

| ラベル                           | ブロック名               | レイアウト                                                 |
| -------------------------------- | ------------------------ | ---------------------------------------------------------- |
| 画像右寄せ: テキスト回り込み     | `text-float-image-end`   | `float: end`（画像を右に配置し、テキストを回り込ませる）   |
| 画像左寄せ: テキスト回り込み     | `text-float-image-start` | `float: start`（画像を左に配置し、テキストを回り込ませる） |
| 画像右寄せ: テキスト回り込み無し | `text-start-image-end`   | テキスト、画像の順に左右に配置（回り込みなし）             |
| 画像左寄せ: テキスト回り込み無し | `image-start-text-end`   | 画像、テキストの順に左右に配置（回り込みなし）             |

### ボタン

| ラベル                   | ブロック名           | 構成                                                  |
| ------------------------ | -------------------- | ----------------------------------------------------- |
| ボタン                   | `button`             | `button`を3つ横に並べる                               |
| テキストリンク           | `button`             | リンク形式の`button`を3つ、`<ul>`のリストとして並べる |
| ファイルダウンロード     | `file`               | `download-file`を3つ横に並べる                        |
| コンテンツナビゲーション | `content-navigation` | ページ内リンクの`button`を8つ、4列のグリッドに並べる  |

### その他

| ラベル      | ブロック名    | 使用アイテム  |
| ----------- | ------------- | ------------- |
| Google Maps | `google-maps` | `google-maps` |
| 区切り線    | `hr`          | `hr`          |

## CSS

アイテムごとに`style.css`がある。すべてを統合したCSSを読み込むときは、[`@burger-editor/css`](../css/)を使う。

### `general.css`のセレクタとカスタムプロパティ

`general.css`は、ブロック全体の基本スタイルを定義する。次のセレクタとカスタムプロパティは公開の仕様なので、プロジェクトのCSSでスタイルを上書き・拡張するときに使える。

| セレクタと変数                                       | 役割                                                                       |
| ---------------------------------------------------- | -------------------------------------------------------------------------- |
| `[data-bge-container]`                               | ブロックコンテナ。レイアウト・余白・背景色などの基本スタイルを適用する要素 |
| `grid`（コンテナタイプ）                             | CSS変数を使ったグリッドレイアウト（`auto-fit`と`auto-fill`に対応）         |
| `inline`（コンテナタイプ）                           | Flexboxによる横並びレイアウト                                              |
| `float`（コンテナタイプ）                            | テキスト回り込みレイアウト                                                 |
| `[data-bgc-flex-box]`                                | WYSIWYG内の横並びFlexbox                                                   |
| `[data-bgc-align]`                                   | WYSIWYG内の段落の左寄せ・中央寄せ・右寄せ                                  |
| `--bge-options-_grid_repeat-min-inline-size--{値名}` | グリッドの折り返し基準幅のプリセット（スタイルオプション）                 |

## スタイルオプション（`--bge-options-*`）

ブロックオプションダイアログの「ブロックのスタイル拡張」に並ぶセレクトボックスは、CSSカスタムプロパティから自動で生成される。選択肢の追加と削除、値の変更は、すべてCSSで行う。

### 宣言の書き方

```css
[data-bge-container] {
	--bge-options-margin--none: 0; /* 選択肢：--bge-options-{カテゴリ}--{値名} */
	--bge-options-margin--normal: 3rem;
	--bge-options-margin--large: 8rem;
	--bge-options-margin: var(--bge-options-margin--normal); /* デフォルト値 */
}

:where([data-bge-container]) {
	margin-block-end: var(--bge-options-margin); /* 値を適用するスタイル */
}
```

- `--bge-options-{カテゴリ}--{値名}`が1つの選択肢になり、カテゴリごとに1つのセレクトボックスにまとまる。選択肢は`値名 (値)`と表示される
- `--bge-options-{カテゴリ}: var(--bge-options-{カテゴリ}--{値名})`で参照した値名が、デフォルト値になる
  - 値のないブロックや、別の値からデフォルト値に選び直したブロックには何も書き込まれず、CSSのデフォルト値が適用される
  - デフォルト値の宣言がないカテゴリには、「指定なし」の選択肢がある
- デフォルト値以外を選ぶと、ブロックのコンテナ要素に`style="--bge-options-{カテゴリ}: var(--bge-options-{カテゴリ}--{値名})"`が書き込まれる。**変数を宣言するだけでは見た目は変わらない**ので、`var(--bge-options-{カテゴリ})`を使うスタイルも書く
- 保存済みの値は、ダイアログで変更しない限り、「決定」を押しても変わらない
  - 選択肢にない値（宣言を削除した、名前を変更した、値を空にして非表示にしたなど）は、「（未定義）」の付いた選択肢になる
  - カテゴリの宣言をすべて削除すると、セレクトボックスは表示されなくなるが、保存済みの値は残る
  - 選んだコンテナタイプや列の自動調整では使われない値は、「決定」を押すと削除される
- カテゴリ名と値名には`--`を含めない。`--`はカテゴリ名と値名の区切りなので、`--bge-options-`より後に`--`が2つ以上ある名前は、選択肢に表示されない
- カテゴリ名の末尾を`-`にしない。区切りの位置がずれて、たとえばカテゴリ名`foo-`と値名`bar`は、カテゴリ名`foo`と値名`-bar`として扱われる

### 標準で用意されているカテゴリ

`general.css`には、次のカテゴリの宣言と、値を適用するスタイルがある。値は`src/general.css`を参照。グリッドで隣の列と行をそろえる条件は、公開ページ向けの[`@burger-editor/css`のREADME](../css/README.md)を参照。

| カテゴリ                       | 値名（太字がデフォルト値）                               | 対象                                                    |
| ------------------------------ | -------------------------------------------------------- | ------------------------------------------------------- |
| `max-width`                    | **`normal`**・`small`・`large`・`full`                   | ブロックの最大幅                                        |
| `margin`                       | **`normal`**・`none`・`small`・`large`                   | ブロックの下の余白                                      |
| `bg-color`                     | **`transparent`**・`white`・`gray`・`blue`・`red`        | ブロックの背景色                                        |
| `padding-block`                | **`none`**・`small`・`medium`・`large`                   | ブロックの上下の内側の余白                              |
| `padding-inline`               | **`default-gutter`**・`none`・`small`・`medium`・`large` | ブロックの左右の内側の余白                              |
| `column-gap`                   | **`normal`**・`none`・`small`・`large`                   | 列の間隔。左右折り返しでは画像とテキストの間隔          |
| `row-gap`                      | **`normal`**・`none`・`small`・`large`                   | 行の間隔                                                |
| `_grid_subgrid-gap`            | **`normal`**・`none`・`small`・`large`                   | グループ内のアイテム同士の間隔（グリッドのみ）          |
| `_grid_repeat-min-inline-size` | **`medium`**・`small`・`large`                           | グリッドの折り返し基準幅（`auto-fit`と`auto-fill`のみ） |

### 独自の値・カテゴリを追加する

エディタに読み込ませるプロジェクトのCSS（設定の`stylesheets`）に、同じ形で宣言を書く。`stylesheets`のCSSは、デフォルトでは`general.css`より優先度の高いカスケードレイヤーに読み込まれる。そのため、同じ名前の変数を書くと値を上書きでき、新しい値名を書くと選択肢が増える。

```css
[data-bge-container] {
	/* 既存のカテゴリに値を追加 */
	--bge-options-bg-color--brand: #eef;

	/* 新しいカテゴリ */
	--bge-options-shadow--none: none;
	--bge-options-shadow--subtle: 0 1px 3px rgb(0 0 0 / 12%);
	--bge-options-shadow: var(--bge-options-shadow--none);
}

:where([data-bge-container]) {
	box-shadow: var(--bge-options-shadow);
}
```

### 選択肢を非表示にする

値を空にすると、その選択肢はセレクトボックスに表示されなくなる。標準の選択肢を非表示にしたいときに使う。

```css
[data-bge-container] {
	--bge-options-bg-color--red: ; /* コロンとセミコロンの間に半角スペースを入れる */
}
```

コロンとセミコロンの間には、必ず半角スペースを入れる。スペースのない`--bge-options-bg-color--red:;`も、現在のブラウザでは空の値として扱われるが、エージェント向けツールの`style_options_list`では無視され、選択肢が残る。

### コンテナタイプ専用のカテゴリ

カテゴリ名を`_grid_`・`_inline_`・`_float_`のいずれかで始めると、そのコンテナタイプのブロックでのみ表示される。セレクトボックスのラベルには、接頭辞を除いた名前が表示される。

```css
[data-bge-container] {
	--bge-options-_grid_align-items--stretch: stretch;
	--bge-options-_grid_align-items--center: center;
	--bge-options-_grid_align-items: var(--bge-options-_grid_align-items--stretch);
}

:where([data-bge-container='grid'], [data-bge-container^='grid:'])
	:where([data-bge-container-frame]) {
	align-items: var(--bge-options-_grid_align-items);
}
```

### エディタが検出する宣言と検出しない宣言

エディタは、ページに読み込まれたスタイルシートを走査し、セレクタが`[data-bge-container]`と一致するルールの宣言だけを検出する。

- 検出する：`[data-bge-container] { … }`、CSSネストで親の中に書いた`.parent { [data-bge-container] { … } }`、`@layer`や`@scope`の中のルール、`@scope ([data-bge-container]) { :scope { … } }`
- 検出しない：`.parent [data-bge-container]`や`:where([data-bge-container])`のように`[data-bge-container]`以外を含むセレクタ、`@media`・`@supports`・`@container`の中のルール

同じ変数の宣言が複数ある場合は、CSSのカスケードと同じ順で優先する。

- 上位のカスケードレイヤーの宣言を優先し、同じレイヤーなら、後に書かれた宣言を優先する
- デフォルト値の指定も同様で、親セレクタの中にネストした指定でも、上位のレイヤーにあればデフォルト値になる。同じレイヤーなら、ネストしていない`[data-bge-container]`の指定を優先する

### 折り返し基準幅のプリセット

グリッドの`auto-fit`と`auto-fill`で使う折り返し基準幅は、スタイルオプションの`_grid_repeat-min-inline-size`で選ぶ。標準の値は、`small`（150px）・`medium`（300px、デフォルト値）・`large`（500px）の3つ。

このカテゴリだけは、ダイアログの「列の自動調整」の下に「折り返し基準幅」として表示される。固定列数を選んでいるときと、`immutable`のブロックでは表示されない。固定列数にして「決定」を押すと、選んだ幅は削除される。

プリセットを追加するには、変数を宣言するだけでよい。

```css
[data-bge-container] {
	--bge-options-_grid_repeat-min-inline-size--x-large: 800px;
}
```

値の上書き、デフォルト値の変更、選択肢の非表示も、ほかのカテゴリと同じ方法でできる。ただし、使用中のプリセットを非表示にすると、そのブロックは1列になる。`medium`は、宣言のないプリセットを参照するブロックの幅にも使われる。`medium`を非表示にするときは、デフォルト値を別のプリセットに変更する。

```css
[data-bge-container] {
	--bge-options-_grid_repeat-min-inline-size: var(
		--bge-options-_grid_repeat-min-inline-size--small
	);
	--bge-options-_grid_repeat-min-inline-size--medium: ;
}
```

`data-bge-container`の値に`:--{値名}`を含むブロックは、そのプリセットの幅で表示される。ダイアログもこの指定を読み取り、「決定」を押すと`style`による指定に置き換える。

`general.css`が対応しているのは`small`・`medium`・`large`だけなので、ほかの名前を使う場合は、プロジェクトのCSSにセレクタが必要になる。そのブロックをエディタで保存し直す前に、`--bge-options-_grid_repeat-min-inline-size--{値名}`を宣言する。

## カスタムアイテム

カスタムアイテムは、[`@burger-editor/core`](../core/)の`createItem()`で作成する。

## ライセンス

Dual Licensed under MIT OR Apache-2.0
