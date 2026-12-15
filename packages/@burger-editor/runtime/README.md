# `@burger-editor/runtime`

BurgerEditor で生成された HTML を、公開ページで動かすブラウザ用ランタイム。カルーセルを、カルーセルごとに保存されたパターンで初期化し、画像のポップアップ（Invoker Commands API ベースのモーダル）を付ける。

## Installation

```sh
yarn add @burger-editor/runtime
```

## Usage

Vite か esbuild でビルドするなら、[`@burger-editor/build`](../build/README.md)のプラグインが、BurgerEditor の設定からパターンの import と初期化のコードを生成する。公開ページのエントリーに`import 'virtual:burger-editor/runtime';`を書くだけでよい。プラグインを使わないときは、次のように自分で初期化する。

```ts
import { initBurgerEditorRuntime } from '@burger-editor/runtime';
import native from '@burger-editor/runtime/carousel/native';

const start = () =>
	initBurgerEditorRuntime({
		carousel: {
			patterns: [{ name: 'native', label: 'ブラウザ標準', module: native }],
		},
	});

if (document.readyState === 'loading') {
	document.addEventListener('DOMContentLoaded', start);
} else {
	start();
}
```

`initBurgerEditorRuntime()`は、`root`の中のカルーセルと画像のポップアップを同期的に初期化し、ランタイムのハンドルを返す。DOM ができる前に呼ぶと何も見つからないので、読み込み中なら`DOMContentLoaded`を待つ。

| オプション          | 値                                                        | 既定値                                   |
| ------------------- | --------------------------------------------------------- | ---------------------------------------- |
| `root`              | `Document`・`Element`・`ShadowRoot`                       | `document`                               |
| `carousel.patterns` | カルーセルのパターンの配列（後述）                        | 実装のない`native`だけ                   |
| `imageModal`        | `false`で無効。`{ closeButtonLabel, closedby, selector }` | `true`（`closeButtonLabel`は`'閉じる'`） |

ハンドルは次のものを持つ。

- `root`: 管理する範囲。ハンドルはこの参照で見分ける
- `init(element)`: 後から`root`に足した内容を初期化する。初期化済みのものは飛ばす。`root`の外の要素を渡すと例外になる
- `destroy()`: 初期化したものをすべて同期的に戻し、`root`を手放す。`root`を DOM から外した後でも使える

`getRuntimes()`は、この document で動いているランタイムのハンドルを配列で返す。別のバンドルが初期化したものと、この document の`ShadowRoot`を管理するものも含む。iframe の中のものは含まない。

### 管理する範囲

- 同じ範囲、またはその祖先・子孫を、2 つのランタイムが管理することはできない。後から呼んだ`initBurgerEditorRuntime()`は、何も変更せずに例外を投げる。別々のバンドルに入ったランタイムどうしでも同じ（document に置く共有レジストリで判定する）。共有レジストリの形式が違う版のランタイムが同じページにあると、`initBurgerEditorRuntime()`と`getRuntimes()`は例外を投げる
- `ShadowRoot`は、document とは別の範囲になる。document のランタイムは`ShadowRoot`の中を初期化しない。`ShadowRoot`の中で使う CSS は、利用者が用意する
- document につながっていない`root`は、例外になる。初期化した`root`を DOM の別の場所へ移すときは、移す前に`destroy()`し、移した後に初期化し直す

## カルーセルのパターン

カルーセルごとの動作は、パターンが決める。ランタイムは、各カルーセルのラッパーの`data-bge-pattern`の名前で、`carousel.patterns`からパターンを選ぶ。属性が無い（空の）カルーセルは、`carousel.patterns`の先頭のパターンになる。ただし、同梱の CSS の矢印とドットは`data-bge-pattern="native"`のカルーセルにだけ当たるので、属性の無い HTML では、`native`で動いても CSS の矢印とドットは出ない（[`@burger-editor/css`の`docs/carousel.md`](../css/docs/carousel.md)）。

`carousel.patterns`は、BurgerEditor の設定の`itemOptions.carousel.patterns`と同じ形。ランタイムが実行するのは、`module`に渡した関数だけ（モジュール指定子から import を生成するのは`@burger-editor/build`）。モジュール指定子（文字列の`module`）を import せず、組み込みのパターンを名前から探すこともしない。

- 組み込みのパターンは、個別のエントリーから import する。現在の組み込みは`native`（`@burger-editor/runtime/carousel/native`）だけで、DOM を変更せず、矢印とドットを`@burger-editor/css`の`::scroll-button()`/`::scroll-marker`に任せる
- 登録されていない名前と、実装（関数）のないパターンは、開発・本番を問わず`console.warn`で知らせ、登録された`native`の実装で動かす。`native`の実装も無ければ、HTML と CSS だけで表示する
- `carousel.patterns`を省略すると、実装のない`native`だけになる。そのため、`native`を渡さないと、カルーセルごとに警告が出る
- 空の配列、名前の重複は、例外になる

### パターンを書く

パターンは、カルーセル 1 つ（`[data-bgi="carousel"]`の要素）を同期的に初期化し、後始末の関数を返す関数。後始末が無くても空の関数を返す。`Promise`は返さない。

```ts
import type { CarouselPatternSetup } from '@burger-editor/runtime';

const cards: CarouselPatternSetup = ({ element, props }) => {
	const controller = new AbortController();
	// props.autoplay, props.loop, props.slidesPerView, props.slidesPerMove, props.accessibleName
	return () => controller.abort();
};
```

`props`は、保存 HTML から読んだ値（`pattern`・`autoplay`・`loop`・`slidesPerView`・`slidesPerMove`・`accessibleName`）。型に合わない値は既定値になる。`loop`は保存された値のまま渡すので、対応しない値を受け取ったときの動作はパターンが決める。`slidesPerView`は保存された値で、レイアウトで実際に表示される枚数は、`@burger-editor/css`が計算したラッパーの`--bge-carousel-per-view`を計算済みスタイルから読む。

カルーセルの探索、パターンの選択、二重の初期化の防止はランタイムが行うので、パターンは行わない。

## `4.0.0-alpha.81`までの版からの移行

- `autoInit()`は無くなった。上の「Usage」のとおり、`DOMContentLoaded`を待って`initBurgerEditorRuntime()`を呼ぶ
- `initCarousel()`と`initImageModal()`は無くなった。`initBurgerEditorRuntime()`の`carousel`と`imageModal`で設定する。戻り値のハンドルの`destroy()`で、両方を戻せる
- カルーセルの矢印・ドット・再生ボタンの生成、ループ、自動再生、フェードは無くなった。アクセシビリティのための変更（外枠の`role="group"`と`aria-roledescription`、スライドの`aria-roledescription`と`aria-labelledby`（キャプションか`alt`を指す名前）、`data-bge-slide-label`の読み直し、フェードで表示中以外のスライドに付ける`inert`）も無くなった。組み込みの`native`は DOM を変更しない。これらが必要なら、それを行うパターンを`carousel.patterns`に渡す
- 同じ範囲（またはその祖先・子孫）で`initBurgerEditorRuntime()`を 2 回呼ぶと、2 回目は例外になる（以前は初期化済みのカルーセルを飛ばした）。後から足した内容は、最初のハンドルの`init()`で初期化する
- `@burger-editor/css`から、生成していた部品のためのルールが無くなった。プロジェクトの CSS が`[data-bge-carousel-button]`・`[data-bge-carousel-markers]`・`[data-bge-carousel-text]`・`[data-bge-carousel-state]`・`[data-bge-carousel-fade]`・`[data-bge-carousel-current]`・`[data-bge-carousel-controls]`や、グリッドの`play`領域を参照していた場合、それらは一致しなくなる
- `initBurgerEditorRuntime()`の`carousel: false`と、`carousel`の`interval`・`previousLabel`・`nextLabel`・`markerLabel`・`playLabel`・`pauseLabel`・`selector`・`root`は無くなった。範囲はトップレベルの`root`で指定する
- 画像のポップアップは、`root`の中だけを初期化する（以前の`initImageModal()`は document 全体を初期化した）

## ブラウザサポート

- 画像のポップアップ: Invoker Commands API（Baseline 2025）
- ランタイム本体: Baseline の機能だけを使う

## ライセンス

MIT
