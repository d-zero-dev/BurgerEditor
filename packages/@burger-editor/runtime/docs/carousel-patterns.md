# カルーセルのパターン

公開ページでのカルーセルの動作は、パターンで決まる。編集者は、設定に登録されたパターンから、カルーセルごとに1つを選ぶ。この文書では、パターンを設定する方法と、独自のパターンを書くために必要な情報を説明する。

- 色・余白・表示枚数・配置だけを変更するときは、パターンを書く必要はない。[`@burger-editor/css`の`docs/carousel.md`](../../css/docs/carousel.md)を参照
- パターンを含むコードをビルドする方法は[`@burger-editor/build`](../../build/README.md)を、ビルドのプラグインを使わずに初期化する方法は[READMEの「使い方」](../README.md#使い方)を参照

この文書は、次の3つに分かれている。

- [全パターン共通](#全パターン共通)：どのパターンにも当てはまる仕様
- [組み込みのパターン](#組み込みのパターン)：BurgerEditorが提供するパターンの一覧と、それぞれの動作
- [サンプル](#サンプル現在位置を表示するパターン)：独自のパターンの例

| 目的                                                   | 参照先                                                                   |
| ------------------------------------------------------ | ------------------------------------------------------------------------ |
| 編集画面で選べるパターンと、その順序を変更する         | [設定](#設定)                                                            |
| 編集画面に表示する設定を変更する                       | [設定](#設定)の`useProps`と、[`useProps`にない設定](#usepropsにない設定) |
| 組み込みのパターンの表示名や実装を変更する             | [組み込みのパターンを変更する](#組み込みのパターンを変更する)            |
| 保存された名前と違うパターンが動作する原因を調べる     | [実行するパターンの決まり方](#実行するパターンの決まり方)                |
| 独自のパターンの関数を書く                             | [パターンの関数](#パターンの関数)                                        |
| 編集者が決めた設定を使う                               | [`props`](#props)                                                        |
| 要素を追加する場所と、変更してはならないものを確認する | [パターンが使うHTML](#パターンが使うhtml)                                |
| 追加した要素のスタイルを書く                           | [パターンとCSS](#パターンとcss)                                          |
| 画面幅によって変わる表示枚数を使う                     | [実際の表示枚数を読み取る](#実際の表示枚数を読み取る)                    |
| 名前、キーボードでの操作、自動再生の停止に対応する     | [アクセシビリティ](#アクセシビリティ)                                    |

## 全パターン共通

### 設定

パターンは、BurgerEditorの設定の`itemOptions.carousel.patterns`に、編集画面に表示する順に書く。先頭のパターンがデフォルトになる。

```js
// burgereditor.config.js
export default {
	itemOptions: {
		carousel: {
			patterns: [
				'native',
				{
					name: 'my-pattern',
					label: '独自のパターン',
					module: './carousel/my-pattern.js',
					useProps: ['slidesPerView'],
				},
			],
		},
	},
};
```

- 省略すると、[組み込みのパターン](#組み込みのパターン)をすべて使う
- 指定すると、組み込みのパターンを、指定した内容で完全に置き換える（マージはしない）。1件以上が必要
- 文字列には、組み込みのパターンの名前を書く。`label`と`useProps`は、[組み込みのパターン](#組み込みのパターン)の一覧にある値になる

オブジェクトには、次の項目を書く。

| 項目       | 値                                                 | 説明                                                                                                                                                      |
| ---------- | -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`     | 空でない文字列（必須）                             | パターンの名前。カルーセルを保存すると、HTMLの`data-bge-pattern`属性に記録される。同じ名前は1回しか使えない                                               |
| `label`    | 空でない文字列（必須）                             | 編集画面の選択肢に表示する文字列                                                                                                                          |
| `module`   | モジュール指定子か、関数（独自のパターンでは必須） | パターンの実装（[パターンの関数](#パターンの関数)を参照）。モジュール指定子の場合は、そのモジュールから関数をデフォルトエクスポートする                   |
| `useProps` | 設定の名前の配列                                   | 編集画面に表示して保存する設定。`autoplay`・`loop`・`slidesPerView`・`slidesPerMove`・`accessibleName`から選ぶ（[`props`](#props)を参照）。省略すると`[]` |
| `override` | 真偽値                                             | 組み込みのパターンと同じ名前に`module`を指定するときに、`true`にする                                                                                      |

`module`の扱いは、公開ページの初期化の方法によって異なる。

- `@burger-editor/build`を使う場合は、モジュール指定子を書く。`./`か`../`で始まるものは、設定ファイルのディレクトリを基準に解決する。関数を書くとビルドエラーになる
- `initBurgerEditorRuntime()`を自分で呼び出す場合は、インポートした関数を渡す。ランタイムは、文字列の`module`をインポートしない

#### `useProps`にない設定

`useProps`にない設定は、編集画面に表示されず、保存するたびにデフォルト値に戻る。編集画面で保存したときも、AIエージェントが書き込んだときも同じである。

次の場合は、保存済みの値を維持する。設定の誤りや一時的な削除で、値を失わないようにするためである。

- カルーセルに記録されているパターンの名前が、設定に登録されていない
- `itemOptions.carousel.patterns`が空の配列などで、使えない。この状態で保存できるのは、設定を`@burger-editor/client`に直接渡すCMSだけである。`@burger-editor/local`などの、設定ファイルを読み込むツールでは、起動時にエラーになる

#### 組み込みのパターンを変更する

組み込みのパターンと同じ名前のオブジェクトを書くと、そのパターンの設定を変更できる。組み込みの`label`と`useProps`は引き継がれないので、必要なものをすべて書く。

- `label`か`useProps`だけを変更するときは、`module`を省略する。実装は組み込みのものを使う（`initBurgerEditorRuntime()`を自分で呼び出す場合は、組み込みの関数を`module`に渡す）
- 実装も置き換えるときは、`module`と`override: true`を書く。`override: true`がないと、`@burger-editor/build`のビルドがエラーになる

```js
{ name: 'native', label: 'ブラウザ標準', module: './carousel/my-native.js', override: true, useProps: ['slidesPerView'] }
```

実装を置き換えても、保存される名前は変わらない。そのため、その名前のカルーセルに適用されるCSSも、そのまま適用される。

### 実行するパターンの決まり方

ランタイムは、カルーセルごとに、保存されたパターンの名前（`data-bge-pattern`属性の値）を読み取り、次の順序で実行するパターンを決める。

```mermaid
flowchart TD
    read["保存された<br>パターン名を<br>読み取る"] --> empty{"属性がないか、<br>空？"}
    empty -->|はい| first["設定の先頭の<br>パターン名を<br>使う"]
    empty -->|いいえ| registered{"同じ名前の<br>パターンが、<br>登録済みで、<br>実装（関数）も<br>ある？"}
    first --> registered
    registered -->|はい| run["そのパターンを<br>実行する"]
    registered -->|いいえ| warn["console.warnで<br>警告する"]
    warn --> native{"登録した<br>nativeに、<br>実装がある？"}
    native -->|はい| fallback["nativeを<br>実行する"]
    native -->|いいえ| css["何も実行しない<br>（HTMLとCSS<br>だけで表示）"]
```

- 警告は、開発環境か本番環境かに関係なく出力する
- `native`で代用したときも、HTMLの`data-bge-pattern`と、パターンに渡す`props.pattern`は、保存された名前のままである。CSSは、保存された名前に対応するものが適用される
- `data-bge-pattern`がないか空のHTMLでは、先頭のパターンが動作しても、パターンの名前で限定したCSSは適用されない

### パターンの関数

パターンは、1つのカルーセルを同期的に初期化し、クリーンアップ関数を返す関数である。クリーンアップが必要ない場合も、空の関数を返す。

```ts
import type { CarouselPatternSetup } from '@burger-editor/runtime';

const myPattern: CarouselPatternSetup = ({ element, props }) => {
	const controller = new AbortController();
	// 要素の追加、イベントリスナーの登録など（signalにはcontroller.signalを渡す）
	return () => controller.abort();
};

export default myPattern;
```

- `element`は、カルーセルのアイテム（`[data-bgi="carousel"]`の要素）
- `props`は、保存済みのHTMLから読み取った設定（[`props`](#props)を参照）
- `Promise`は返さない（`async`関数にしない）。関数以外の値を返すと、ランタイムは例外をスローする

カルーセルの検索、パターンの選択、二重の初期化の防止は、ランタイムが行う。パターンには書かない。

ランタイムは、次の順序でパターンを呼び出す。

```mermaid
sequenceDiagram
    participant page as 公開ページのスクリプト
    participant runtime as ランタイム
    participant pattern as パターン
    page->>runtime: initBurgerEditorRuntime()を呼び出す
    loop カルーセルごと
        runtime->>pattern: elementとpropsを渡して実行する
        pattern-->>runtime: クリーンアップ関数を返す
    end
    runtime->>runtime: 画像のポップアップを初期化する
    runtime-->>page: ハンドルを返す
    page->>runtime: 内容を追加した後に、init(element)を呼び出す
    Note over runtime,pattern: まだ初期化していないカルーセルと<br>ポップアップだけを、同じ順序で初期化する
    page->>runtime: destroy()を呼び出す
    Note over runtime,pattern: 初期化と逆の順序で、すべて元に戻す
    runtime->>pattern: クリーンアップ関数を呼び出す
```

- 画像のポップアップは、パターンの後に初期化する。パターンが同期的に複製したスライドのポップアップも、対象になる
- パターンが例外をスローすると、`initBurgerEditorRuntime()`は、それまでに初期化したものを元に戻してから、同じ例外をスローする。例外をスローしたパターンが変更した内容は、クリーンアップ関数がないので元に戻らない。例外が発生する可能性のある処理は、HTMLを変更する前に行う
- `init(element)`で例外が発生したときは、先に初期化したカルーセルを元に戻さずに、同じ例外をスローする。例外をスローしたカルーセルは、次に`init()`を呼び出したときに、もう一度初期化する

#### クリーンアップで元に戻すもの

`destroy()`の後に、同じカルーセルをもう一度初期化することがある。クリーンアップ関数では、パターンが変更したものをすべて、初期化の前の状態に戻す。

- 追加した要素と、複製したスライド
- 変更した属性・クラス・`style`
- イベントリスナー・オブザーバー・タイマー・アニメーション

### `props`

| 項目             | 保存先                         | 値                                 | デフォルト値           | 意味                                                                                                                                           |
| ---------------- | ------------------------------ | ---------------------------------- | ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `pattern`        | `data-bge-pattern`属性         | 文字列                             | 設定の先頭のパターン名 | 保存されたパターンの名前                                                                                                                       |
| `autoplay`       | `data-bge-autoplay`属性        | 真偽値                             | `false`                | 自動再生するかどうか                                                                                                                           |
| `loop`           | `data-bge-loop`属性            | `'none'`か`'infinite'`か`'rewind'` | `'none'`               | 端まで移動した後の動作。`none`は両端で止まる。`infinite`は末尾と先頭を見た目の上でつなげる。`rewind`は末尾から先頭に戻る（見た目は連続しない） |
| `slidesPerView`  | `style`属性の`--per-view`      | 1以上の数（小数を含む）            | `1`                    | 編集者が決めた表示枚数。実際に表示される枚数とは異なることがある（[実際の表示枚数を読み取る](#実際の表示枚数を読み取る)を参照）                |
| `slidesPerMove`  | `data-bge-slides-per-move`属性 | 1以上の整数                        | `1`                    | 1回の移動で動く枚数                                                                                                                            |
| `accessibleName` | `data-bge-accessible-name`属性 | 文字列                             | `''`                   | カルーセル全体のアクセシブルな名前                                                                                                             |

- `props`には、`useProps`に書いていない項目も含まれる
- 保存されていない値と、型に合わない値（手書きのHTMLなど）は、デフォルト値になる
- `props`は読み取り専用で、パターンを実行するときに1回だけ作成する。初期化の後に属性を変更しても反映されない

設定をどのように使うかは、パターンで決める。対応しない値を受け取っても、ランタイムは値を変更せず、警告もしない。パターンを書くときは、次のことを決める。

- 対応する設定を`useProps`に書く。対応しない設定を書くと、編集者が変更しても何も起こらない項目が、編集画面に表示される
- `loop`の一部の値だけに対応する場合は、対応しない値を受け取ったときの動作を決める。編集画面の選択肢は、パターンごとに減らせない

### パターンが使うHTML

パターンに渡されるのは、BurgerEditorが保存した状態のHTMLである。構造と各部の名前は、[`@burger-editor/css`の「HTMLの構造」](../../css/docs/carousel.md#htmlの構造)を参照。各部は、次の方法で取得する。

| 対象             | 取得する方法                                                                                                               |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------- |
| スライドのリスト | `element.querySelector('[data-bge-list]')`。スライドの`<picture>`にも同じ属性があるが、最初に見つかるのはリストである      |
| ラッパー         | スライドのリストの`parentElement`                                                                                          |
| スライド         | スライドのリストの`children`                                                                                               |
| スライドの名前   | スライドの`data-bge-slide-label`属性。キャプションの文字（ない場合は画像の代替テキスト）が入る。空か、属性がないHTMLもある |

HTMLを変更するときは、次のことを守る。

- 要素は、ラッパーの直下に追加する。スライドのリストの前と後のどちらに追加してもよい。フォーカスの移動と読み上げの順序はDOMの順序で、見た目の位置は[グリッド領域](#グリッド領域)で決まる
- アイテム・ラッパー・スライドのリスト・スライドの親子関係を変えない。間に別の要素を入れると、共通のCSSが適用されなくなる
- 保存された`data-bge-*`属性と、`style`属性の`--per-view`などの値は変更しない。パターンが状態を記録するときは、保存された属性と重ならない名前の属性かクラスを使う
- 保存された文字列（`data-bge-slide-label`と`props.accessibleName`）を、HTMLとして扱わない。要素に設定するときは、`innerHTML`ではなく、`textContent`か`setAttribute()`を使う
- 追加する要素に、`data-bge-container`・`data-bge-container-frame`・`data-bge-group`・`data-bge-item`属性を付けない。ランタイムが、[アイテムの中に追加されたブロック構造](../README.md#アイテムの中に追加されたブロック構造)として削除する

スライドのリストは`tabindex="0"`で、横にスクロールする要素である。スクロールで移動するパターンは、タッチ・トラックパッド・キーボードによるブラウザ標準のスクロールをそのまま使える。

### パターンとCSS

[`@burger-editor/css`](../../css/README.md)のCSSは、適用される範囲が2つに分かれる。

- すべてのカルーセルに適用されるもの：ラッパーのグリッド、スライドの横並び・幅・余白、横スクロールとスナップ、画像とキャプション
- 特定の名前のパターンだけに適用されるもの：[組み込みのパターン](#組み込みのパターン)の操作用の要素など

パターン固有のCSSは、`data-bge-pattern`属性で範囲を限定し、プロジェクトのCSSに書く。`@burger-editor/css`より後に読み込む。

```css
[data-bgi='carousel'] > [data-bge-pattern='my-pattern'] {
	/* ラッパー */
}

[data-bgi='carousel'] > [data-bge-pattern='my-pattern'] > [data-bge-list] {
	/* スライドのリスト */
}
```

この2つのセレクタの詳細度は、共通のCSSのラッパーとスライドのリストのルールと同じである（[上書きに必要な詳細度](../../css/docs/carousel.md#上書きに必要な詳細度)を参照）。

パターン固有のCSSは、JavaScriptが動作していないときにも適用される。JavaScriptを読み込む前、パターンの代わりに`native`が動作したとき、編集画面のプレビューが該当する。スクロールバーやスライドを非表示にするスタイルは、パターンが初期化のときに付けるクラスや属性で限定し、JavaScriptが動作しなくてもすべてのスライドを見られるようにする。

#### グリッド領域

ラッパーは、すべてのパターンで、`list`・`previous`・`markers`・`next`の4つの領域があるグリッドになる（定義と図は、[`@burger-editor/css`の「配置」](../../css/docs/carousel.md#配置)を参照）。`list`には、スライドのリストが配置される。パターンが追加した要素は、`grid-area`で`previous`・`markers`・`next`のどれかに配置できる。`grid-area`を指定しない要素は、空いている領域に、DOMの順序で配置される。別の配置にするときは、`grid-template-areas`を上書きする。

#### 参照できる変数

共通のCSSは、パターンの名前に関係なく、すべてのカルーセルで次の変数を宣言する。パターンのCSSとJavaScriptから参照できる。

| 変数                                                                                                             | 値                                                                                      |
| ---------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `--bge-carousel-per-view`                                                                                        | 実際の表示枚数（[実際の表示枚数を読み取る](#実際の表示枚数を読み取る)を参照）           |
| `--bge-carousel-gap`                                                                                             | スライド間の余白                                                                        |
| `--bge-carousel-button-*`・`--bge-carousel-previous-icon`・`--bge-carousel-next-icon`・`--bge-carousel-marker-*` | 操作用の要素のスタイル（[一覧](../../css/docs/carousel.md#矢印とドットのスタイル変数)） |

操作用の要素のスタイルの変数を、共通のCSSはどの要素にも適用しない。パターンのCSSで参照すると、プロジェクトのCSSで指定した値が、そのパターンの要素にも適用される。参照するかどうかは、パターンで決める。

#### 実際の表示枚数を読み取る

プロジェクトのCSSは、画面幅ごとに表示枚数の上限を指定できる（[表示枚数を画面幅に応じて変更する](../../css/docs/carousel.md#表示枚数を画面幅に応じて変更する)を参照）。そのため、`props.slidesPerView`と、実際に表示される枚数は異なることがある。実際の枚数が必要なときは、ラッパーの計算済みスタイルから読み取る。

```ts
const perView = Number(
	getComputedStyle(wrapper).getPropertyValue('--bge-carousel-per-view'),
);
```

- 画面幅によって変わるので、使うたびに読み取るか、`ResizeObserver`などで更新する
- `@burger-editor/css`を読み込んでいないページでは`0`に、`@property`に対応していないブラウザでは`NaN`になる

### アクセシビリティ

共通のHTMLとCSSが用意するのは、キーボードでスクロールできるスライドのリストと、動きを減らす設定に従うスクロールである。パターンが追加した要素と動作のアクセシビリティは、パターンが責任を持つ。

- カルーセル全体の名前：`accessibleName`を、どの要素にどのロールとともに設定するかを決める。空文字列の場合の動作も決める。名前を使わないパターンでは、`useProps`に`accessibleName`を書かない。スライドや、スライドを選ぶ要素のグループなど、一部の要素の名前には使わない
- スライドの名前：スライドを選ぶ要素やスライド自体に名前を付けるときは、`data-bge-slide-label`を使う。空の場合に使う名前（番号など）も決める
- 複製したスライド：`infinite`などのために複製したスライドは、支援技術とキーボード操作の対象から外す。`inert`属性を使うと、ポインターの操作も無効になり、複製の中のリンクとポップアップをクリックできなくなる
- 操作用の要素：ロール、名前、キーボードでの操作、無効と選択中の状態を用意する
- 自動再生：自動で始まり5秒を超えて続く動きには、一時停止・停止・非表示のいずれかの手段が必要になる（[WCAG 2.2の達成基準2.2.2](https://www.w3.org/TR/WCAG22/#pause-stop-hide)）
- 動きを減らす設定：JavaScriptのアニメーションと自動再生は、`prefers-reduced-motion`を確認してから実行する。`scrollTo()`などのスクロールでは、`behavior`を指定しなければ、共通のCSSの`scroll-behavior`に従う。`behavior: 'smooth'`を指定する場合も、先に`prefers-reduced-motion`を確認する
- 強制カラーモード：背景色だけで状態を示す要素は、`forced-colors: active`でも区別できるようにする

操作用の要素のロールとキーボード操作は、[WAI-ARIA Authoring Practices GuideのCarousel Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/)を参考にできる。

### ブラウザの標準機能の不足を補うとき

ブラウザの標準機能で動作するパターンを、対応していないブラウザのために補う場合は、機能を1つずつ検出し、足りない機能だけを補う。対応しているブラウザでは、標準機能と重複する要素を追加しない。

```ts
if (!CSS.supports('selector(::scroll-marker)')) {
	// ::scroll-markerに対応していないブラウザだけで行う処理
}
```

組み込みのパターンを補う場合は、同じ名前で実装を置き換える（[組み込みのパターンを変更する](#組み込みのパターンを変更する)を参照）。名前が変わらないので、対応しているブラウザでは、そのパターンのCSSがそのまま適用される。

### 編集画面での表示

パターンは、公開ページだけで動作する。編集画面のプレビューでは実行されず、HTMLとCSSだけで表示される。パターンが追加する要素は、プレビューには表示されない。

## 組み込みのパターン

| 名前                | 編集画面の表示 | `useProps`      | モジュール                               |
| ------------------- | -------------- | --------------- | ---------------------------------------- |
| [`native`](#native) | ブラウザ標準   | `slidesPerView` | `@burger-editor/runtime/carousel/native` |

`@burger-editor/build`は、モジュールを自動でインポートする。`initBurgerEditorRuntime()`を自分で呼び出す場合は、使うパターンのモジュールをインポートして渡す。

### `native`

ブラウザの標準機能だけで動作する。

- 動作：HTMLを変更しない。スライドの移動は、ブラウザの横スクロールとスナップで行う
- 対応する設定：`slidesPerView`。ほかの設定は使わない
- 追加する要素：なし
- CSS：矢印とドットを、`::scroll-button()`と`::scroll-marker`に対応したブラウザで表示する（[`native`の矢印とドット](../../css/docs/carousel.md#nativeの矢印とドット)を参照）

## サンプル：現在位置を表示するパターン

表示中のスライドの番号と総数（`2 / 5`、`1–3 / 7`など）を、スライドのリストの下に表示する例を示す。独自のパターンの書き方を示すためのもので、BurgerEditorが提供するパターンではない。

設定に登録する。

```js
// burgereditor.config.js
export default {
	itemOptions: {
		carousel: {
			patterns: [
				'native',
				{
					name: 'position',
					label: '現在位置を表示',
					module: './carousel/position.ts',
					useProps: ['slidesPerView'],
				},
			],
		},
	},
};
```

パターンの関数を書く。表示中のスライドは、スライドのリストを基準にした`IntersectionObserver`で調べる。9割以上が見えているスライドを、表示中とみなす。

```ts
// carousel/position.ts
import type { CarouselPatternSetup } from '@burger-editor/runtime';

const position: CarouselPatternSetup = ({ element }) => {
	const list = element.querySelector('[data-bge-list]');
	const wrapper = list?.parentElement;
	if (!list || !wrapper) {
		return () => {};
	}
	const slides = [...list.children];
	const status = document.createElement('p');
	status.className = 'carousel-position';
	wrapper.append(status);

	const visible = new Set<Element>();
	const observer = new IntersectionObserver(
		(entries) => {
			for (const { target, intersectionRatio } of entries) {
				if (intersectionRatio >= 0.9) {
					visible.add(target);
				} else {
					visible.delete(target);
				}
			}
			const first = slides.findIndex((slide) => visible.has(slide)) + 1;
			const last = slides.findLastIndex((slide) => visible.has(slide)) + 1;
			if (first > 0) {
				status.textContent = `${first === last ? first : `${first}–${last}`} / ${slides.length}`;
			}
		},
		{ root: list, threshold: 0.9 },
	);
	for (const slide of slides) {
		observer.observe(slide);
	}

	return () => {
		observer.disconnect();
		status.remove();
	};
};

export default position;
```

追加した要素のスタイルを、プロジェクトのCSSに書く。

```css
[data-bgi='carousel'] > [data-bge-pattern='position'] > .carousel-position {
	grid-area: markers;
	margin: 0;
	text-align: center;
}
```
