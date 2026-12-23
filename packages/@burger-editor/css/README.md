# `@burger-editor/css`

BurgerEditorで作成したページを表示するためのCSS。公開ページで読み込むと、ブロックがグリッド・横並び・回り込みでレイアウトされ、画像・カルーセル・テーブルなどのアイテムにデフォルトのスタイルが適用される。

内容は、[`@burger-editor/blocks`](../blocks/)の`general.css`と各アイテムの`style.css`を1ファイルに統合したもの。エディタのJavaScriptには依存しない。画像のポップアップやカルーセルのパターンなどの動作が必要な場合は、[`@burger-editor/runtime`](../runtime/)も読み込む。

## インストール

```sh
yarn add @burger-editor/css
```

## 使い方

プロジェクトのCSSから`@import`する。バンドラー（Viteなど）が、`package.json`の`exports`の`style`条件で解決して統合する。

```css
@import '@burger-editor/css';
```

## 関連パッケージ

| パッケージ                            | 関係                                                     | 使い分け                                     |
| ------------------------------------- | -------------------------------------------------------- | -------------------------------------------- |
| [`@burger-editor/blocks`](../blocks/) | CSSの生成元（本パッケージは、このCSSを統合して生成する） | 表示だけなら、本パッケージだけで足りる       |
| [`@burger-editor/core`](../core/)     | HTMLの構造（`[data-bge-container]`など）の仕様を定義     | 表示だけなら不要                             |
| [`@burger-editor/client`](../client/) | 編集UI。編集画面では、`blocks`のCSSを直接使う            | 編集UIを組み込むだけなら、本パッケージは不要 |

## 仕組み

公開ページの表示は、次の3つで決まる。

1. BurgerEditorの編集画面が、編集者の選んだ設定をHTMLの属性（`data-bge-container`など）と`style`属性に出力する
2. 本パッケージのCSSが、その属性を参照してデフォルトのスタイルを適用する
3. プロジェクトのCSSが、デフォルトのスタイルを上書きする

カルーセルでは、編集者がカルーセルごとに選んだパターンを、ランタイム（[`@burger-editor/runtime`](../runtime/)）が初期化する。組み込みのパターン`native`はDOMを変更せず、本パッケージのCSSだけで表示する。操作用の要素を生成するパターンでは、その要素のスタイルもパターンが用意する。本パッケージのCSSには、ランタイムが生成する要素のためのルール（`[data-bge-carousel-*]`のセレクタ）はない。

プロジェクトのCSSを`burgereditor.config.js`の`stylesheets`に追加すると、編集画面のプレビューにも適用される。また、プロジェクトのCSSで宣言した値が、編集画面の選択肢に表示される（[ブロックのスタイル拡張のカテゴリ](#ブロックのスタイル拡張のカテゴリ)を参照）。

## ブロックのレイアウト

### HTMLの構造

BurgerEditorは、ブロックを次の構造で保存する。

```html
<div
	data-bge-name="image3"
	data-bge-container="grid:3"
	class="（編集画面の「独自class設定」）"
	id="bge-（編集画面の「ID設定」）"
	style="--bge-options-margin: var(--bge-options-margin--large)">
	<div data-bge-container-frame>
		<div data-bge-group>
			<div data-bge-item>
				<div data-bgi="image"><!-- アイテムの内容 --></div>
			</div>
		</div>
		<!-- グループの数だけdata-bge-groupが繰り返される -->
	</div>
</div>
```

| 要素                         | 役割                                                                     |
| ---------------------------- | ------------------------------------------------------------------------ |
| `[data-bge-container]`       | ブロック全体。余白・最大幅・背景色を適用する要素                         |
| `[data-bge-container-frame]` | グループを配置する要素。グリッド・横並び・回り込みのレイアウトを適用する |
| `[data-bge-group]`           | 1列分のグループ。アイテムが縦方向に配置される                            |
| `[data-bge-item]`            | アイテムを1つ格納する要素                                                |
| `[data-bgi]`                 | アイテムの内容。値はアイテム名（`image`・`carousel`など）                |

### 編集画面の設定とHTML

BurgerEditorは、編集者がブロックオプションで選んだ値を次のように出力する。`data-bge-container`の値は、コロン区切りで連結する（例：`grid:auto-fit:ul`）。

| 編集画面の項目                   | 出力先                                        | 値                                                                                                                                            |
| -------------------------------- | --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| コンテナタイプ                   | `data-bge-container`の先頭                    | `grid`（グリッド）・`inline`（横並び）。`float`（左右折り返し）はブロック定義で決まる値で、編集画面では変更できない                           |
| 列の自動調整                     | `data-bge-container`                          | 自動調整の場合は`auto-fill`または`auto-fit`。固定列数の場合は出力されない                                                                     |
| 基準列数（固定列数の場合）       | `data-bge-container`                          | `1`〜`5`                                                                                                                                      |
| 折り返し基準幅（自動調整の場合） | ブロックの`style`属性                         | `--bge-options-_grid_repeat-min-inline-size: var(--bge-options-_grid_repeat-min-inline-size--<値名>)`。デフォルト値を選んだ場合は出力されない |
| 横方向配置（横並びの場合）       | `data-bge-container`                          | `start`・`center`・`end`・`between`・`around`・`evenly`                                                                                       |
| 縦向配置（横並びの場合）         | `data-bge-container`                          | `align-start`・`align-center`・`align-end`・`align-stretch`・`align-baseline`                                                                 |
| 回り込み（左右折り返しの場合）   | `data-bge-container`                          | `start`・`end`                                                                                                                                |
| セマンティック要素               | `data-bge-container`と要素名                  | `ul`・`ol`。選ぶと、`[data-bge-container-frame]`が`ul`か`ol`に、`[data-bge-group]`が`li`に変換される。`div`の場合は出力されない               |
| リンクエリア機能                 | 各`[data-bge-group]`の`data-bge-linkarea`属性 | 有効な場合は、値のない属性が出力される                                                                                                        |
| ブロックのスタイル拡張           | ブロックの`style`属性                         | `--bge-options-<カテゴリ>: var(--bge-options-<カテゴリ>--<値名>)`。デフォルト値を選んだカテゴリは出力されない                                 |
| 独自class設定                    | ブロックの`class`属性                         | 入力した文字列                                                                                                                                |
| ID設定                           | ブロックの`id`属性                            | 入力した文字列の先頭に`bge-`を付加したもの                                                                                                    |

`immutable`（編集者がコンテナタイプを変更できないブロック）と`wrap`・`nowrap`は、ブロック定義（カタログ）に従って`data-bge-container`に出力される値で、編集画面では変更できない。

### 本パッケージのCSSが適用するスタイル

#### すべてのブロック

`[data-bge-container]`に、次のスタイルを適用する。`var()`の値は、[ブロックのスタイル拡張のカテゴリ](#ブロックのスタイル拡張のカテゴリ)として宣言している。

| CSSプロパティ      | 値                                                         |
| ------------------ | ---------------------------------------------------------- |
| `inline-size`      | `100%`                                                     |
| `max-inline-size`  | `var(--bge-options-max-width)`                             |
| `padding-block`    | `var(--bge-options-padding-block)`                         |
| `padding-inline`   | `var(--bge-options-padding-inline)`                        |
| `margin-block-end` | `var(--bge-options-margin)`。親要素内の最後のブロックは`0` |
| `margin-inline`    | `auto`（中央揃え）                                         |
| `background-color` | `var(--bge-options-bg-color)`                              |
| `container`        | `bge-container / inline-size`                              |

`[data-bge-container-frame]`が`ul`か`ol`の場合は、リストの余白とマーカーをリセットする。`li`の`[data-bge-group]`のマーカーもリセットする。

#### グリッド（`grid`）

`[data-bge-container-frame]`に`display: grid`を適用する。列数の決まり方は、編集画面の「列の自動調整」によって異なる。

- 固定列数の場合は、`data-bge-container`の数値が列数になる。数値がない場合は1列になる。この数値は、`[data-bge-container-frame]`の`--bge-grid-col`に設定される
- `auto-fit`か`auto-fill`の場合は、`repeat(auto-fit, minmax(最小幅, 1fr))`のように、その値を使って列を生成する。列数は、ブラウザがコンテナの幅から決定する。コンテナの幅が最小幅より狭い場合は、最小幅をコンテナの幅まで縮小するので、列はコンテナからはみ出さない

`auto-fit`と`auto-fill`の1列の最小幅には、`--bge-repeat-min-inline-size`の値を使う。この値は、`_grid_repeat-min-inline-size`カテゴリで選んだ値になる。

- デフォルト値は`medium`（300px）。`small`は150px、`large`は500px
- `style`属性に宣言があるブロック（デフォルト値以外を選んだブロックなど）では、コンテナに直接指定した`--bge-repeat-min-inline-size`よりも、`style`属性で宣言した値を優先する
- 宣言のない値を参照するブロックは、`medium`の幅になる（`medium`を選択肢から除外していない場合）

グループ内のアイテムの配置は、1つのグループにある`[data-bge-item]`の数によって異なる。

- 1〜8個の場合は、`[data-bge-group]`をサブグリッド（subgrid）にする。グループは、アイテムの数と同じ行数だけ、親のグリッドの行にまたがる。隣り合う列で、同じ順番のアイテム（例：画像の下の見出し）の高さがそろう
- 9個以上の場合は、サブグリッドを使わず、グループ内で縦に並べる。隣の列とは行がそろわない

そのほかに、次のスタイルを適用する。

- 列の間隔には`--bge-options-column-gap`、行の間隔には`--bge-options-row-gap`の値を使う
- `[data-bge-item]`を、`bge-item`という名前のコンテナ（`container-type: inline-size`）にする

#### 横並び（`inline`）

`[data-bge-container-frame]`に`display: flex`と`flex-wrap: wrap`を適用する。

- 「横方向配置」は、`justify-content`に適用する。指定がない場合は`center`になる。`between`は`space-between`、`around`は`space-around`、`evenly`は`space-evenly`に対応する
- 「縦向配置」は、`align-items`に適用する。指定がない場合は`stretch`になる。`align-start`・`align-center`・`align-end`・`align-stretch`・`align-baseline`は、それぞれ`start`・`center`・`end`・`stretch`・`baseline`に対応する
- `nowrap`の場合は、`flex-wrap: nowrap`を適用する
- `immutable`のブロックでは、各グループに`flex: 1 1 auto`を適用する。グループが2つで、一方に幅を指定した画像（`[data-bge-scale]`）がある場合は、その画像のグループの幅を固定し、もう一方のグループを伸縮させる
- 間隔には、グリッドと同じ変数を使う

#### 左右折り返し（`float`）

- `[data-bge-container-frame]`の最初の子要素（画像のグループ）に`float`を適用し、`start`の場合は左、`end`の場合は右に配置する。最初の子要素の幅は、内容に合わせる（`fit-content`）
- 最初の子要素とテキストの間隔には、`--bge-options-column-gap`の値を使う
- `[data-bge-container-frame]`の末尾で、回り込みを解除する

### ブロックのスタイル拡張のカテゴリ

BurgerEditorは、編集画面の「ブロックのスタイル拡張」の選択肢を、`[data-bge-container]`のルールにある`--bge-options-<カテゴリ>--<値名>`の宣言から生成する。本パッケージのCSSは、次のカテゴリを宣言している。

| カテゴリ                       | 値名と値                                                                                  | デフォルト値     | 用途                                                                                                      |
| ------------------------------ | ----------------------------------------------------------------------------------------- | ---------------- | --------------------------------------------------------------------------------------------------------- |
| `max-width`                    | `small`（25rem）・`normal`（50rem）・`large`（75rem）・`full`（100dvi）                   | `normal`         | ブロックの最大幅                                                                                          |
| `margin`                       | `none`（0）・`small`（1rem）・`normal`（3rem）・`large`（8rem）                           | `normal`         | ブロックの下の余白                                                                                        |
| `bg-color`                     | `transparent`・`white`（#fff）・`gray`（#dfdfdf）・`blue`（#eaf3f8）・`red`（#fcc）       | `transparent`    | ブロックの背景色                                                                                          |
| `padding-block`                | `none`（0）・`small`（1rem）・`medium`（3rem）・`large`（5rem）                           | `none`           | ブロックの上下の内側の余白                                                                                |
| `padding-inline`               | `none`（0）・`small`（1rem）・`medium`（3rem）・`large`（5rem）・`default-gutter`（2rem） | `default-gutter` | ブロックの左右の内側の余白                                                                                |
| `column-gap`                   | `none`（0）・`small`（0.5rem）・`normal`（1rem）・`large`（5rem）                         | `normal`         | 列の間隔。左右折り返しでは画像とテキストの間隔                                                            |
| `row-gap`                      | `none`（0）・`small`（0.5rem）・`normal`（1rem）・`large`（5rem）                         | `normal`         | 行の間隔                                                                                                  |
| `_grid_subgrid-gap`            | `none`（0）・`small`（0.5rem）・`normal`（1rem）・`large`（1rem）                         | `normal`         | グループ内のアイテム同士の間隔。グリッドのブロックでのみ表示される。編集画面では`subgrid-gap`と表示される |
| `_grid_repeat-min-inline-size` | `small`（150px）・`medium`（300px）・`large`（500px）                                     | `medium`         | `auto-fit`と`auto-fill`の1列の最小幅。編集画面では「折り返し基準幅」と表示される                          |

それぞれの値は`--bge-options-<カテゴリ>--<値名>`、デフォルト値は`--bge-options-<カテゴリ>: var(--bge-options-<カテゴリ>--<値名>)`の形で宣言している。編集者がデフォルト値以外を選ぶと、BurgerEditorはブロックの`style`属性に`--bge-options-<カテゴリ>: var(--bge-options-<カテゴリ>--<値名>)`を出力する。

### プロジェクトのCSSで変更できること

レイアウトのルールの大部分は`:where()`で囲んでいるので、詳細度は0になる。プロジェクトのCSSは、属性セレクタ1つ（詳細度(0,1,0)）で上書きできる。

レイアウトのルールのうち、詳細度が0でないものは次のとおり（アイテムのスタイルは含まない）。上書きするには、同じかそれ以上の詳細度で、本パッケージのCSSより後に読み込む必要がある。

| ルール                                                           | 詳細度  |
| ---------------------------------------------------------------- | ------- |
| カテゴリと値の宣言（`[data-bge-container]`）                     | (0,1,0) |
| `ul`・`ol`・`li`のリストのリセット                               | (0,0,1) |
| 左右折り返しで、回り込みを解除する`::after`                      | (0,0,1) |
| グリッドで各グループが占める行数（`--item-count`）               | (0,4,0) |
| グリッドで、9個以上のアイテムをグループ内で縦に並べる            | (0,3,0) |
| `immutable`の横並びで、グループが2つの場合の伸縮                 | (0,4,0) |
| WYSIWYG内の`data-bgc-flex-box`・`data-bgc-align`の値ごとのルール | (0,1,0) |

本パッケージのCSSをカスケードレイヤーに読み込むと、詳細度に関係なく上書きできる。レイヤーに属さないルールは、レイヤー内のルールより常に優先されるため。

```css
@import '@burger-editor/css' layer(bge);
```

#### 縦横比を指定していない画像

画像（`image`アイテムとカルーセルのスライド）の`img`は、縦横比の指定がない場合、`width`属性と`height`属性の縦横比で表示される。編集画面で「縦横比」を「オリジナル」にした画像と、サイズを「画像基準」にした画像が該当する。読み込む前から高さが決まるので、遅延読み込みの画像でもレイアウトはずれない。

ただし、本パッケージのCSSより優先度の低いカスケードレイヤーで、プロジェクトのCSSが`img`の`aspect-ratio`を指定している場合は、その値になる（本パッケージのCSSの指定は`aspect-ratio: var(--aspect-ratio, revert-layer)`）。該当するレイヤーは、本パッケージのCSSの読み込み方によって異なる。

- レイヤーに入れずに読み込んだ場合は、プロジェクトのすべてのレイヤーが該当する
- `layer(bge)`で読み込んだ場合は、`bge`より前に宣言したレイヤーが該当する

#### 上書きしない値

HTMLの`style`属性に出力された値（編集者が編集画面で決めた値）は、プロジェクトのCSSで上書きしない。画面幅に応じてカルーセルの表示枚数を調整するときは、専用の変数を使う（[`docs/carousel.md`](./docs/carousel.md)を参照）。

#### 値を変更する

プロジェクトのCSSで値を再宣言すると、その値名を選んだすべてのブロックで値が変更される。編集画面の選択肢に表示される値も変更される。

```css
[data-bge-container] {
	--bge-options-margin--large: 6rem;
	--bge-options-bg-color--blue: #e6f0ff;
}
```

`@media`の中で再宣言すると、公開ページでは画面幅ごとに値が変更される。編集画面では`@media`の中の宣言を参照しないため、選択肢に表示される値（`large (8rem)`など）は、`@media`の外の値のままになる。

```css
@media (max-width: 767px) {
	[data-bge-container] {
		--bge-options-margin--large: 4rem;
	}
}
```

#### デフォルト値を変更する

プロジェクトのCSSで`--bge-options-<カテゴリ>`を再宣言すると、編集者が何も選んでいないブロックの値が変更される。編集画面でデフォルトとして表示される値も変更される。

```css
[data-bge-container] {
	--bge-options-padding-block: var(--bge-options-padding-block--small);
}
```

#### 値を追加・削除する

プロジェクトのCSSで、`[data-bge-container]`のルールに新しい値名を宣言すると、編集画面の選択肢に追加される。値を空（`: ;`。コロンとセミコロンの間に空白が必要）にすると、選択肢から除外される。

```css
[data-bge-container] {
	--bge-options-margin--xlarge: 12rem; /* 選択肢に追加される */
	--bge-options-bg-color--red: ; /* 選択肢から除外される */
}
```

新しいカテゴリを追加する場合は、値の宣言に加えて、その値をCSSプロパティに適用するルールもプロジェクトのCSSに書く必要がある。書き方は[`style-axes`](https://github.com/d-zero-dev/BurgerEditor/blob/dev/skills/building-burger-editor-projects/references/style-axes.md)を参照。

#### 折り返し基準幅を変更する

`_grid_repeat-min-inline-size`の値とデフォルト値は、ほかのカテゴリと同じように、`[data-bge-container]`のルールで再宣言・追加・削除できる。値を適用するためのセレクタを書く必要はない。

```css
[data-bge-container] {
	--bge-options-_grid_repeat-min-inline-size--x-large: 800px; /* 選択肢に追加される */
}
```

使用中の値を空にして選択肢から除外すると、そのブロックは1列になる。

`data-bge-container`の値に`:--<値名>`を含むブロックは、その値名の幅で表示される。本パッケージのCSSが対応しているのは、`:--small`・`:--medium`・`:--large`の3つ。ほかの名前を使う場合は、`--bge-repeat-min-inline-size`を切り替えるルールがプロジェクトのCSSに必要になる。

編集画面のブロックオプションで「決定」を押すと、この指定は`style`属性の宣言に置き換わる。そのため、次の2点に注意する。

- 公開ページのCSSは、エディタと同じバージョンにする。バージョンが違うと、`style`属性で指定した幅が適用されないことがある
- 独自の名前を使うブロックは、エディタで保存し直す前に`--bge-options-_grid_repeat-min-inline-size--<値名>`を宣言する。宣言がないと`medium`の幅になる

#### レイアウトを上書きする

次の例では、狭い画面で、固定列数のグリッドをすべて1列にする。`--bge-grid-col`は詳細度0で宣言しているため、属性セレクタ1つで上書きできる。

```css
@media (max-width: 767px) {
	[data-bge-container-frame] {
		--bge-grid-col: 1;
	}
}
```

## WYSIWYG内の属性

リッチテキストアイテム（`wysiwyg`）のツールバーで編集者がフレックスボックスや文字揃えを選ぶと、BurgerEditorは次の属性を出力する。本パッケージのCSSは、属性の値に応じたスタイルを適用する。

| 属性                  | BurgerEditorが出力する値                                                                                                         | 本パッケージのCSSが適用するスタイル                                                                                                                                                            |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `[data-bgc-flex-box]` | ツールバーの「フレックスボックス」ボタンは`start`を出力する。CSSは`center`・`end`・`between`・`around`・`evenly`にも対応している | `display: flex`・`flex-wrap: wrap`・`align-items: center`と、ブロックと同じ変数の`gap`。`justify-content`は値に応じて`start`・`center`・`end`・`space-between`・`space-around`・`space-evenly` |
| `[data-bgc-align]`    | `start`・`center`・`end`                                                                                                         | 値に応じた`text-align`                                                                                                                                                                         |

属性の有無で適用するルールは`:where()`で囲んでいるので、詳細度は0になる。値ごとのルールの詳細度は(0,1,0)。

## 含まれるアイテムのスタイル

`button`・`carousel`・`details`・`download-file`・`google-maps`・`hr`・`image`・`import`・`table`・`title-h2`・`title-h3`・`wysiwyg`・`youtube`の13種類。

アイテムごとのHTMLの構造・CSSカスタムプロパティ・プロジェクトのCSSでの上書き方法は、次のドキュメントを参照。

- カルーセル：[`docs/carousel.md`](./docs/carousel.md)（矢印とドットのスタイル変数、セレクタ、表示されるブラウザ、詳細度）

## ブラウザサポート

本パッケージのCSSは、CSSネスト・`:has()`・サブグリッド・コンテナサイズクエリーなど、比較的新しい機能を使う。対象ブラウザは、サイトごとに決める。

機能ごとのBaseline、未対応のブラウザでの見え方、古いブラウザを対象にするときの方針は、[`docs/browser-support.md`](./docs/browser-support.md)を参照。画像のポップアップなど、JavaScriptの機能については、[`@burger-editor/runtime`](../runtime/README.md#ブラウザサポート)を参照。

## ライセンス

Dual Licensed under MIT OR Apache-2.0
