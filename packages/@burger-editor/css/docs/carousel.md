# カルーセルのスタイル

本パッケージのCSSは、`carousel`アイテムに最小限のスタイル（スライドの横並び・1枚ずつのスナップ・円形の矢印とドット）だけを適用する。デザインに合わせたスタイルは、プロジェクトのCSSで上書きして実装する。矢印とドットの色・大きさ・記号は、[矢印とドットのスタイル変数](#矢印とドットのスタイル変数)を1か所に書くだけで変更できる。

編集画面・本パッケージのCSS・プロジェクトのCSS・ランタイム（`@burger-editor/runtime`）の役割分担は、[READMEの「仕組み」](../README.md#仕組み)を参照。

## HTMLの構造

BurgerEditorは、カルーセルを次の構造で保存する（エディタが再読み込みに使う`data-bge`属性は省略）。

```html
<div data-bgi="carousel">
	<!-- ラッパー：パターン・全体設定と表示枚数 -->
	<div
		data-bge-pattern="native"
		data-bge-autoplay="false"
		data-bge-loop="none"
		data-bge-slides-per-move="1"
		data-bge-accessible-name=""
		style="--per-view: 1">
		<!-- スライドのリスト（スクロールする要素） -->
		<div data-bge-list tabindex="0">
			<!-- スライド -->
			<figure
				data-bge-slide-label="説明1"
				style="--css-width: 100cqi; --object-fit: cover; --aspect-ratio: revert">
				<!-- 通常はdiv、リンクの場合はa、ポップアップの場合はbutton -->
				<div>
					<picture data-bge-list>
						<source srcset="/sp1.png" media="(max-width: 767px)" />
						<img src="/pc1.png" alt="説明1" width="400" height="300" loading="lazy" />
					</picture>
				</div>
				<figcaption></figcaption>
			</figure>
			<!-- スライドの数だけfigureが繰り返される -->
		</div>
	</div>
</div>
```

ラッパーとスライドのリストには、class属性がない。本パッケージのCSSは、次のセレクタで選択している。プロジェクトのCSSでも同じセレクタを使う。

| 選択する要素     | セレクタ                                                            |
| ---------------- | ------------------------------------------------------------------- |
| ラッパー         | `[data-bgi='carousel'] > :has(> [data-bge-list])`                   |
| スライドのリスト | `[data-bgi='carousel'] > :has(> [data-bge-list]) > [data-bge-list]` |
| スライド         | `[data-bgi='carousel'] [data-bge-list] > figure`                    |

スライドの`<picture>`にも`data-bge-list`属性がある。そのため、`[data-bgi='carousel'] [data-bge-list]`のような子孫セレクタは、画像のリストにも一致する。スライドのリストを選択するときは、ラッパーから子結合子（`>`）で指定する。

## CSSカスタムプロパティ

カルーセルのレイアウトには、次のカスタムプロパティを使う。

| プロパティ           | 出力元と出力先                                                                  | 値                                                                  | 本パッケージのCSSでの用途                                                                                                                                  |
| -------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--per-view`         | BurgerEditorがラッパーの`style`属性に出力する                                   | 編集画面の「表示枚数」（1以上の数。小数も指定できる）               | この値と、プロジェクトのCSSで指定した上限（`--bge-carousel-max-per-view`）から、実際の表示枚数（`--bge-carousel-per-view`）を計算し、スライド1枚の幅に使う |
| `--bge-carousel-gap` | 本パッケージのCSSがラッパーで宣言する                                           | ブロックの列の間隔（`--bge-options-column-gap`）の値                | スライド間の余白（`column-gap`）と、スライドの幅の計算。`@property`で`<length>`として登録している                                                          |
| `--css-width`        | BurgerEditorがスライド（`figure`）の`style`属性に出力する                       | 編集画面の画像の幅。「基準」の場合は`cqi`、「画像基準」の場合は`px` | スライドの内容（`div`・`a`・`button`）と`img`の幅。`cqi`は、スライドの幅を基準にする                                                                       |
| `--object-fit`       | BurgerEditorがスライドの`style`属性に出力する（「画像基準」の場合は出力しない） | 常に`cover`                                                         | `img`の`object-fit`                                                                                                                                        |
| `--aspect-ratio`     | BurgerEditorがスライドの`style`属性に出力する（「画像基準」の場合は出力しない） | 編集画面の「縦横比」（`16/9`など）。「オリジナル」の場合は`revert`  | `img`の`aspect-ratio`。縦横比の指定がない場合（`revert`など）は、`img`の`width`属性と`height`属性の縦横比になる                                            |

`--per-view`・`--css-width`・`--object-fit`・`--aspect-ratio`は、編集者が編集画面で決める値なので、プロジェクトのCSSで上書きしない。画面幅に応じて表示枚数を変更するときだけは、次の方法で上限を指定する。

### 表示枚数を画面幅に応じて変更する

表示枚数は編集者が編集画面で決めるが、編集画面では1つの数しか指定できない。狭い画面で枚数を減らすなど、画面幅に応じた調整が必要なときは、プロジェクトのCSSで上限の変数を指定する。

| 変数                          | 指定する場所                                                       | 意味                                                                                                |
| ----------------------------- | ------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------- |
| `--per-view`                  | BurgerEditorが出力する`style`属性                                  | 編集者が編集画面で決めた表示枚数                                                                    |
| `--bge-carousel-max-per-view` | プロジェクトのCSS（`[data-bgi='carousel']`、またはその祖先の要素） | 表示枚数の上限。指定しない場合は上限なし                                                            |
| `--bge-carousel-per-view`     | 本パッケージのCSS（ラッパー）                                      | 実際の表示枚数。`min(--per-view, --bge-carousel-max-per-view)`。プロジェクトのCSSでは参照だけを行う |

実際の表示枚数は、スライドの幅の計算に使う。表示枚数が必要なカルーセルのパターンも、この値を参照する。指定するのは上限なので、編集者が上限より少ない枚数を設定したカルーセルは、その枚数のまま表示される。

次の例では、狭い画面で、表示枚数を1にする。

```css
@media (max-width: 767px) {
	[data-bgi='carousel'] {
		--bge-carousel-max-per-view: 1;
	}
}
```

- `--per-view`自体は上書きしない。`style`属性の値なので`!important`が必要になり、編集者が編集画面で設定した値を無視することになる
- `--bge-carousel-max-per-view`には、単位なしの1以上の数を指定する。`0`は1として扱う。`2px`のような数値でない値は無効になり、編集者が設定した値に関係なく1として扱う（エラーは表示されない）
- `grid-auto-columns`を直接上書きしない。表示枚数を参照するパターンは`--bge-carousel-per-view`を使うので、パターンが扱う枚数と、表示される枚数が一致しなくなる

### スライド間の余白を変更する

プロジェクトのCSSで、ラッパーの`--bge-carousel-gap`を再宣言する。`style`属性の値ではないので、`!important`は必要ない（必要な詳細度は[上書きに必要な詳細度](#上書きに必要な詳細度)を参照）。再宣言しない場合は、ブロックの列の間隔の値を使う。

## 矢印とドットのスタイル変数

矢印とドットは、CSSの疑似要素（`::scroll-button()`と`::scroll-marker`）で描画する。見た目には、次の変数を使う。描画されるブラウザについては、[矢印とドットの表示方法](#矢印とドットの表示方法)を参照。

デフォルト値は、`[data-bgi='carousel']`で宣言している。プロジェクトのCSSでも、`[data-bgi='carousel']`（または、その内側の要素）に書く。`:root`に書いた値は、`[data-bgi='carousel']`のデフォルト値が優先されるので、適用されない。

```css
[data-bgi='carousel'] {
	--bge-carousel-button-color: #fff;
	--bge-carousel-button-background: #333;
	--bge-carousel-button-border: none;
	--bge-carousel-previous-icon: url('/icons/arrow-left.svg');
	--bge-carousel-next-icon: url('/icons/arrow-right.svg');
	--bge-carousel-marker-current-background: #e00;
}
```

### 矢印

| 変数                                     | デフォルト値             | 適用先                                                                                                                   |
| ---------------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| `--bge-carousel-button-size`             | `2.5rem`                 | 最小の幅と高さ                                                                                                           |
| `--bge-carousel-button-font-size`        | `1.5rem`                 | 文字の記号の大きさ。`url()`の画像には適用されず、画像は固有のサイズで描画される                                          |
| `--bge-carousel-button-color`            | `currentcolor`           | 記号と枠線の色                                                                                                           |
| `--bge-carousel-button-background`       | `transparent`            | 背景                                                                                                                     |
| `--bge-carousel-button-border`           | `1px solid currentcolor` | 枠線                                                                                                                     |
| `--bge-carousel-button-radius`           | `50%`                    | 角丸                                                                                                                     |
| `--bge-carousel-button-disabled-opacity` | `0.3`                    | 先頭・末尾で無効になった矢印の不透明度                                                                                   |
| `--bge-carousel-previous-icon`           | `'‹'`                    | 「前へ」の矢印の記号。文字列または`url()`（SVGなどの画像）。それ以外の値（`none`など）は無視され、デフォルトの記号に戻る |
| `--bge-carousel-next-icon`               | `'›'`                    | 「次へ」の矢印の記号。文字列または`url()`                                                                                |

### ドット

| 変数                                       | デフォルト値   | 適用先                                                                                                                                                                            |
| ------------------------------------------ | -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--bge-carousel-marker-size`               | `0.75rem`      | 円の直径                                                                                                                                                                          |
| `--bge-carousel-marker-target-size`        | `1.5rem`       | クリックできる範囲の幅と高さ。円はその中央に描画される                                                                                                                            |
| `--bge-carousel-marker-color`              | `currentcolor` | 枠線と塗りの基準色                                                                                                                                                                |
| `--bge-carousel-marker-border-width`       | `1px`          | 円の枠線の太さ。`0`で枠線なし                                                                                                                                                     |
| `--bge-carousel-marker-border-color`       | `currentcolor` | 円の枠線の色                                                                                                                                                                      |
| `--bge-carousel-marker-radius`             | `50%`          | 円の角丸。クリックできる範囲の角丸は、この値に余白（クリックできる範囲と円の差の半分）を足した値になる。`0`にすると、円は正方形に、クリックできる範囲は角丸0.375remの正方形になる |
| `--bge-carousel-marker-current-background` | `currentcolor` | 現在のドットの塗り                                                                                                                                                                |
| `--bge-carousel-marker-gap`                | `0.5rem`       | ドット（クリックできる範囲）の間隔                                                                                                                                                |

ドットの色は、矢印の色（`--bge-carousel-button-color`）とは別の変数で決まる。矢印の色だけを変更しても、ドットの色は変わらない。

`--bge-carousel-marker-size`・`--bge-carousel-marker-target-size`・`--bge-carousel-marker-border-width`には、長さを指定する（`0`は単位なしでよい）。数値だけの値（`0.75`など）や`auto`は無効になり、デフォルトの大きさ（円12px・クリックできる範囲24px・枠線1px）に戻る。

ドットのクリックできる範囲は、デフォルトでは1.5rem四方になる。ルートの`font-size`が16pxの場合は24pxで、WCAG 2.2の達成基準2.5.8「ターゲットのサイズ（最低限）」が求めるサイズと同じである。円の直径とクリックできる範囲の差は、透明な枠線にしている。そのため、円の枠線は内側の影（`box-shadow: inset`）で描画し、塗りは`background-clip: padding-box`で円の内側に限定している。

### 記号を変更した場合のアクセシブルな名前

記号を変数で変更しても、矢印のアクセシブルな名前（支援技術が読み上げるテキスト）は変わらない。名前は、`content`の代替テキストで指定しているため。

### 変数で変更できないもの

次のものは、変数を使わず、プロジェクトのCSSで直接指定する。

- 矢印とドットの位置は、ラッパーのグリッドで指定する（[配置](#配置)を参照）
- 変数にない見た目（ホバー時の見た目、影など）は、[矢印とドットのセレクタ](#矢印とドットのセレクタ)に書く

## 矢印とドットの表示方法

本パッケージのCSSが矢印とドットを描画するのは、パターンが`native`のカルーセル（ラッパーの`data-bge-pattern="native"`）だけ。ほかのパターンのカルーセルでは描画せず、スクロールバーを残す。操作用の要素はパターンごとに異なるので、パターンが生成する要素に、CSSの矢印とドットが重ならないようにしている。

- `native`を独自の実装で置き換えた場合も、属性は`native`のままなので描画される
- `data-bge-pattern`がないHTMLと、値が空のHTML（手書きのHTMLなど）では描画されない

パターンが`native`のカルーセルでは、ブラウザによって表示が異なる。

| ブラウザ                                        | 矢印とドットの表示                                                                                 |
| ----------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `::scroll-marker`に対応したブラウザ（Chromium） | 本パッケージのCSSが、疑似要素`::scroll-button()`と`::scroll-marker`で描画する                      |
| `::scroll-marker`に対応していないブラウザ       | 描画されない。閲覧者はスクロールバーと横スクロール（タッチ・トラックパッド）でスライドを切り替える |

組み込みのパターン`native`は、DOMを変更しない。未対応のブラウザで矢印とドットを表示するには、それらを生成するパターンを使う。生成した要素のスタイルは、そのパターンが用意する。

## 矢印とドットのセレクタ

[矢印とドットのスタイル変数](#矢印とドットのスタイル変数)にない見た目をプロジェクトのCSSで変更するときは、次のセレクタに書く。表に示したのは、セレクタの末尾の部分だけ。実際には`[data-bgi='carousel']`から書き、ラッパーを`[data-bge-pattern='native']`で限定する。

| 対象                         | セレクタ                                                 |
| ---------------------------- | -------------------------------------------------------- |
| 「前へ」の矢印               | `[data-bge-list]::scroll-button(inline-start)`           |
| 「次へ」の矢印               | `[data-bge-list]::scroll-button(inline-end)`             |
| 先頭・末尾で無効になった矢印 | `[data-bge-list]::scroll-button(*):disabled`             |
| ドットのグループ             | `[data-bge-list]::scroll-marker-group`                   |
| ドット                       | `[data-bge-list] > figure::scroll-marker`                |
| 現在のドット                 | `[data-bge-list] > figure::scroll-marker:target-current` |

これらのルールは、本パッケージのCSSと同じように`@supports selector(::scroll-marker)`の中に書く。ブラウザは、未対応の疑似要素を含むセレクタリストを、ルールごと無効にする。そのため、ほかのセレクタと1つのセレクタリストにまとめると、未対応のブラウザでは、ほかのセレクタの宣言も適用されなくなる。

```css
@supports selector(::scroll-marker) {
	[data-bgi='carousel'] [data-bge-pattern='native'] > [data-bge-list]::scroll-button(*) {
		color: #fff;
		background: #333;
		border: none;
	}
}
```

### 矢印とドットのアクセシブルな名前

- 矢印のアクセシブルな名前（支援技術が読み上げるテキスト）は、本パッケージのCSSの`content: var(--bge-carousel-previous-icon) / '前のスライド'`（「次へ」の矢印は`var(--bge-carousel-next-icon) / '次のスライド'`）で決まる。記号は変数で変更する。`content`を直接上書きする場合は、`/`の後ろの名前も書く必要がある。省略すると、記号が名前になる
- ドットのアクセシブルな名前は、本パッケージのCSSの`content: '' / attr(data-bge-slide-label)`で決まる。ドットの`content`を上書きする場合は、`/ attr(data-bge-slide-label)`を残す

## 配置

本パッケージのCSSは、ラッパーを次のグリッドにし、スライドのリスト・矢印・ドットを領域名で配置する。

```css
/* 本パッケージのCSSのデフォルト */
grid-template-areas:
	'list list list'
	'previous markers next';
grid-template-columns: auto 1fr auto;
row-gap: 0.5rem;
```

| 領域名     | 配置される要素   |
| ---------- | ---------------- |
| `list`     | スライドのリスト |
| `previous` | 「前へ」の矢印   |
| `markers`  | ドットのグループ |
| `next`     | 「次へ」の矢印   |

プロジェクトのCSSで、ラッパーの`grid-template-areas`と`grid-template-columns`を上書きすると、スライドのリスト・矢印・ドットの並び順を変更できる。矢印とドットを描画しない場合（`native`以外のパターンと、未対応のブラウザ）、その領域は空になる。パターンが操作用の要素を生成する場合は、その配置もパターンで決まる。

## スライドの幅と画像

本パッケージのCSSは、スライドと画像に次のスタイルを適用する。

- スライドの幅は、`(100% - var(--bge-carousel-gap) * (var(--bge-carousel-per-view) - 1)) / var(--bge-carousel-per-view)`になる。スライドのリストは`grid-auto-flow: column`でスライドを横方向に配置し、各スライドの先頭でスナップする（`scroll-snap-align: start`）
- スライド（`figure`）は、`container-type: inline-size`のコンテナになる。`--css-width`の`cqi`は、スライドの幅を基準にする。プロジェクトのCSSでスライドの中にコンテナクエリーを書いた場合も、スライドの幅が基準になる
- スライドの内容（`div`・`a`・`button`）の幅は、`var(--css-width, 100%)`になる
- `img`には、`inline-size: var(--css-width, auto)`・`aspect-ratio: var(--aspect-ratio, revert-layer)`・`object-fit: var(--object-fit, unset)`を適用する。縦横比の指定がない場合は、`width`属性と`height`属性の縦横比に戻るので、読み込む前から高さが決まる。プロジェクトのCSSの`aspect-ratio`が優先される場合については、[READMEの「縦横比を指定していない画像」](../README.md#縦横比を指定していない画像)を参照
- `figcaption`は、空の場合は`display: none`になる

## 上書きに必要な詳細度

本パッケージのCSSは、カスケードレイヤーを使っていない。プロジェクトのCSSもレイヤーなしで書く場合、上書きするには、同じかそれ以上の詳細度で、本パッケージのCSSより後に読み込む必要がある。[矢印とドットのスタイル変数](#矢印とドットのスタイル変数)は`[data-bgi='carousel']`（詳細度(0,1,0)）で宣言しているので、プロジェクトのCSSでも`[data-bgi='carousel']`に書けばよい。

主なルールの詳細度は次のとおり。

| 対象                          | 詳細度  |
| ----------------------------- | ------- |
| ラッパー                      | (0,2,0) |
| スライドのリスト              | (0,3,0) |
| スライド・`img`・`figcaption` | (0,1,1) |
| 矢印                          | (0,3,1) |
| 無効になった矢印              | (0,4,1) |
| ドット                        | (0,3,2) |
| 現在のドット                  | (0,4,2) |

本パッケージのCSSをカスケードレイヤーに読み込むと、詳細度に関係なく上書きできる（[READMEの「プロジェクトのCSSで変更できること」](../README.md#プロジェクトのcssで変更できること)を参照）。ただし、`style`属性に出力された値（`--per-view`など、編集者が編集画面で決めた値）は、レイヤーに読み込んだ場合も上書きの対象にしない（[表示枚数を画面幅に応じて変更する](#表示枚数を画面幅に応じて変更する)を参照）。

## アクセシビリティのために維持すること

本パッケージのCSSは、次の処理を行っている。プロジェクトのCSSで上書きする場合も、同じ処理を維持する必要がある。

- 動きを減らす設定：スクロールを`smooth`にするのは、`prefers-reduced-motion: no-preference`の場合だけ。アニメーションを追加する場合も、同じメディアクエリーの中に書く
- 強制カラーモード：現在のドットは背景色で示し、`forced-colors: active`では`forced-color-adjust: none`と`background-color: CanvasText`で区別を維持している。現在のドットの見た目を変更する場合は、強制カラーモードでも区別できるようにする
- スクロールバー：スクロールバーを非表示にするのは、矢印とドットを表示する場合（パターンが`native`で、`::scroll-marker`に対応したブラウザ）だけ。未対応のブラウザで非表示にすると、マウスを使う閲覧者がスライドを切り替えられなくなる

## 必要なブラウザ機能

カルーセルのCSSは、CSSネスト・`:has()`・`@property`・コンテナクエリーの単位（`cqi`）・`infinity`定数（`min()`の中）を使う。いずれもBaselineに含まれる。

矢印の記号の変数は、`@property`の`syntax`に`<string>`と`<url>`を指定して登録している。この指定が有効になることは、Chromium 161・Firefox 162・WebKit 27.2で確認した。`<string>`に対応していないブラウザでは、`@property`のルール全体が無効になるので、矢印の記号に不正な値を指定しても、デフォルトの記号に戻らない。デフォルト値の宣言は残るので、不正な値を指定しない限り、記号の表示は変わらない。

- CSSネストか`:has()`に対応していないブラウザでは、カルーセルのルールが適用されず、スライドが縦に並ぶ
- `@property`に対応していないブラウザでは、`column-gap`が単位なしの`0`（値名`none`）の場合に、スライドの幅の計算が無効になる
- `::scroll-button()`・`::scroll-marker`・`:target-current`に対応しているのはChromiumだけで、Baselineではない。矢印とドットが表示されるのも、Chromiumだけになる

ほかの機能を含む、本パッケージ全体のブラウザサポートは、[`browser-support.md`](./browser-support.md)を参照。
