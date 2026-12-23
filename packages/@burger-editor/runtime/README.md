# `@burger-editor/runtime`

BurgerEditorで生成したHTMLを、公開ページで動作させるブラウザ用のランタイム。次の処理を行う。

- カルーセルを、カルーセルごとに保存されたパターンで初期化する
- 画像のポップアップ（Invoker Commands APIを使うモーダル）を追加する
- アイテムの中に後から追加された、新しいブロック構造を削除する

## インストール

```sh
yarn add @burger-editor/runtime
```

## 使い方

ビルドにViteかesbuildを使う場合は、[`@burger-editor/build`](../build/README.md)のプラグインを使う。プラグインが、BurgerEditorの設定から、パターンのインポートと初期化のコードを生成する。公開ページのエントリーポイントには、`import 'virtual:burger-editor/runtime';`を書くだけでよい。

プラグインを使わない場合は、次のように自分で初期化する。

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

`initBurgerEditorRuntime()`は、`root`の監視を開始し（[アイテムの中に追加されたブロック構造](#アイテムの中に追加されたブロック構造)を参照）、`root`の中のカルーセルと画像のポップアップを同期的に初期化して、ランタイムのハンドルを返す。DOMが構築される前に呼び出すと、初期化の対象が見つからない。documentの読み込み中は、`DOMContentLoaded`を待ってから呼び出す。

| オプション          | 値                                                                                | デフォルト値                             |
| ------------------- | --------------------------------------------------------------------------------- | ---------------------------------------- |
| `root`              | `Document`・`Element`・`ShadowRoot`                                               | `document`                               |
| `carousel.patterns` | カルーセルのパターンの配列（[カルーセルのパターン](#カルーセルのパターン)を参照） | 実装のない`native`だけ                   |
| `imageModal`        | `false`で無効。`{ closeButtonLabel, closedby, selector }`                         | `true`（`closeButtonLabel`は`'閉じる'`） |

ハンドルには、次のプロパティとメソッドがある。

- `root`：管理する範囲。ハンドルは、この参照で識別する
- `init(element)`：後から`root`に追加した内容を初期化する
  - 初期化済みのものは処理しない
  - まだ処理していない監視の通知がある場合は、先に処理する
  - `root`の外の要素を渡すと、例外をスローする。ただし、監視によって削除された要素と、その中の要素を渡した場合は、何もしない
- `destroy()`：監視を停止し、初期化したものをすべて同期的に元に戻して、`root`の管理を終了する。削除したブロック構造は元に戻さない。`root`をDOMから外した後でも呼び出せる

`getRuntimes()`は、このdocumentで動作しているランタイムのハンドルを、配列で返す。別のバンドルが初期化したランタイムと、このdocumentの`ShadowRoot`を管理するランタイムも含む。iframeの中のランタイムは含まない。

### 管理する範囲

- 同じ範囲、またはその祖先・子孫を、2つのランタイムが管理することはできない。後から呼び出した`initBurgerEditorRuntime()`は、何も変更せずに例外をスローする
- 範囲の重複は、documentに置く共有レジストリで判定する。そのため、別々のバンドルに含まれるランタイム同士でも、同じように例外をスローする
- 共有レジストリの形式が異なるバージョンのランタイムが同じページにあると、`initBurgerEditorRuntime()`と`getRuntimes()`は例外をスローする
- `ShadowRoot`は、documentとは別の範囲として扱う。documentを管理するランタイムは、`ShadowRoot`の中を初期化しない。`ShadowRoot`の中で使うCSSは、自分で用意する
- documentに接続されていない`root`を渡すと、例外をスローする。初期化した`root`をDOMの別の場所に移すときは、移す前に`destroy()`を呼び出し、移した後でもう一度初期化する

## アイテムの中に追加されたブロック構造

ブロック構造とは、`data-bge-container`・`data-bge-container-frame`・`data-bge-group`・`data-bge-item`のいずれかの属性がある要素を指す。

公開ページのCSSは、コンテナ・グループ・アイテムが入れ子にならないことを前提としている。アイテムの中にブロック構造があると、外側のブロックのCSSが適用され、列や並びが崩れる。

ランタイムは、`destroy()`を呼び出すまで`root`を監視する。アイテム（`[data-bge-item]`）の中に、後から新しいブロック構造が追加されると、削除して`console.error`で報告する。監視を無効にするオプションはない。

- アイテムの中にブロック構造が新しく追加された場合は、その要素を中身も含めて削除する。その要素を囲む要素と、隣の内容は残す
- アイテムの中の要素に、上の属性が追加された場合は、その属性だけを削除し、要素は残す。属性の値の変更は対象外

### 削除しないもの

- ページにもともとあった内容を含むブロック構造。スクリプトがアイテムの中に移したブロックや、もともとあった内容を新しい構造で囲んだもの（`innerHTML`で書き換えたものも含む）が該当する。表示していた内容が消えないように、そのまま残して`console.error`で報告する。残したブロック構造には、外側のブロックのCSSが適用される
- 監視を開始した時点か、`init()`に内容を渡した時点で、すでに入れ子になっていたブロック構造
  - スクリプトがアイテムの中で移動した場合や、`innerHTML`などで同じ場所に再生成した場合も残す
  - 文字を変更して再生成したものや、代わりに追加された構造は、もともとあったものと区別できないので、残して`console.error`で報告する
  - 複製して追加したものや、`innerHTML +=`などで追加した新しいブロックは削除する
- アイテムの外に追加されたブロックと、追加された時点でその中にあった入れ子のブロック構造。後でスクリプトがアイテムの中に移動しても残す
- `root`の外にあるもの。documentを管理するランタイムは、`ShadowRoot`の中を監視しない

### 監視の制限

ランタイムは、変更された後に通知を受け取って処理する。そのため、次の制限がある。

- 挿入される前に防ぐことはできない。次の描画より前に削除するが、挿入から削除までの間に行われたこと（スクリプトの実行や、値の読み取りなど）は元に戻らない
- 次の場合は、それ以上削除せずに残し、`console.error`で報告する。削除を繰り返すと、ページが応答しなくなるため
  - 削除した直後に、同じ要素がもう一度追加された場合
  - 1つのタスクの中で、削除した回数が1000回に達した場合（ブロック構造を再生成するスクリプトがある場合など）
- Reactなどが管理するDOMに、ブロック構造を生成して追加する仕組みとは競合する
- 公開ページで、`bge-import`の中にHTMLを読み込むスクリプトや、`bge-import`をHTMLで置き換えるスクリプトを使うと、読み込んだブロックが削除される。`bge-import`を含むコンテナ全体を置き換えるか、公開前に取り込んでおけば、影響を受けない

documentの読み込み中に初期化した場合は、`DOMContentLoaded`から監視を開始する。パーサーが追加する内容を削除しないようにするためである。

## カルーセルのパターン

カルーセルの動作は、パターンで決まる。ランタイムは、カルーセルのラッパーの`data-bge-pattern`にある名前で、`carousel.patterns`からパターンを選択する。`data-bge-pattern`がないか空のカルーセルには、`carousel.patterns`の先頭のパターンを使う。

ただし、`@burger-editor/css`の矢印とドットは、`data-bge-pattern="native"`のカルーセルにのみ適用される。`data-bge-pattern`がないHTMLでは、`native`のパターンで動作しても、CSSの矢印とドットは表示されない（[`@burger-editor/css`の`docs/carousel.md`](../css/docs/carousel.md)を参照）。

`carousel.patterns`の形式は、BurgerEditorの設定の`itemOptions.carousel.patterns`と同じ。ランタイムが実行するのは、`module`に渡した関数だけである。文字列の`module`（モジュール指定子）はインポートせず、組み込みのパターンを名前から検索することもない。モジュール指定子からインポートのコードを生成するのは、`@burger-editor/build`である。

- 組み込みのパターンは、パターンごとのエントリーポイントからインポートする。現在の組み込みは`native`（`@burger-editor/runtime/carousel/native`）だけ。`native`はDOMを変更せず、矢印とドットは`@burger-editor/css`の`::scroll-button()`と`::scroll-marker`で表示する
- 登録されていない名前のカルーセルと、実装（関数）のないパターンのカルーセルは、登録された`native`の実装で動作する。このとき、開発環境か本番環境かに関係なく、`console.warn`で警告する。`native`の実装もない場合は、HTMLとCSSだけで表示する
- `carousel.patterns`を省略すると、実装のない`native`だけが登録される。そのため、`native`の実装を渡さないと、カルーセルごとに警告が出力される
- 空の配列を渡した場合と、名前が重複している場合は、例外をスローする

### パターンを書く

パターンは、1つのカルーセル（`[data-bgi="carousel"]`の要素）を同期的に初期化し、クリーンアップ関数を返す関数である。クリーンアップが必要ない場合も、空の関数を返す。`Promise`は返さない。

```ts
import type { CarouselPatternSetup } from '@burger-editor/runtime';

const cards: CarouselPatternSetup = ({ element, props }) => {
	const controller = new AbortController();
	// props.autoplay, props.loop, props.slidesPerView, props.slidesPerMove, props.accessibleName
	return () => controller.abort();
};
```

`props`は、保存済みのHTMLから読み取った値（`pattern`・`autoplay`・`loop`・`slidesPerView`・`slidesPerMove`・`accessibleName`）で、型に合わない値はデフォルト値になる。次の2つは、使い方に注意する。

- `loop`は、保存された値のまま渡される。対応していない値を受け取ったときの動作は、パターンで決める
- `slidesPerView`は、保存された値である。レイアウトで実際に表示される枚数は、ラッパーの計算済みスタイルの`--bge-carousel-per-view`（`@burger-editor/css`が計算した値）から読み取る

カルーセルの検索、パターンの選択、二重の初期化の防止は、ランタイムが行う。パターンには書かない。

## `4.0.0-alpha.81`以前のバージョンからの移行

- `autoInit()`を削除した。[使い方](#使い方)の例のように、`DOMContentLoaded`を待って`initBurgerEditorRuntime()`を呼び出す
- `initCarousel()`と`initImageModal()`を削除した。代わりに、`initBurgerEditorRuntime()`の`carousel`と`imageModal`で設定する。戻り値のハンドルの`destroy()`で、両方の初期化を元に戻せる
- カルーセルの次の機能を削除した。組み込みの`native`はDOMを変更しない。これらが必要な場合は、その処理を行うパターンを`carousel.patterns`に渡す
  - 矢印・ドット・再生ボタンの生成
  - ループ、自動再生、フェード
  - アクセシビリティのための変更
    - ラッパーの`role="group"`と`aria-roledescription`
    - スライドの`aria-roledescription`と`aria-labelledby`（キャプションか`alt`を、スライドの名前として参照する）
    - `data-bge-slide-label`の更新（現在のキャプションか`alt`から再設定する）
    - フェードで、表示中のスライド以外に付ける`inert`
- 同じ範囲（またはその祖先・子孫）で`initBurgerEditorRuntime()`を2回呼び出すと、2回目は例外をスローする。以前は、初期化済みのカルーセルを処理しないだけだった。後から追加した内容は、最初のハンドルの`init()`で初期化する
- `@burger-editor/css`から、ランタイムが生成していた要素のためのルールを削除した。プロジェクトのCSSで次のものを参照している場合、その指定は適用されなくなる
  - `[data-bge-carousel-button]`・`[data-bge-carousel-markers]`・`[data-bge-carousel-text]`・`[data-bge-carousel-state]`・`[data-bge-carousel-fade]`・`[data-bge-carousel-current]`・`[data-bge-carousel-controls]`
  - グリッドの`play`領域
- `initBurgerEditorRuntime()`の`carousel: false`と、`carousel`の`interval`・`previousLabel`・`nextLabel`・`markerLabel`・`playLabel`・`pauseLabel`・`selector`・`root`を削除した。範囲は、トップレベルの`root`で指定する
- 画像のポップアップは、`root`の中だけを初期化する。以前の`initImageModal()`は、document全体を初期化していた
- アイテムの中に後から追加された、新しいブロック構造を削除するようになった（[アイテムの中に追加されたブロック構造](#アイテムの中に追加されたブロック構造)を参照）。アイテムの中にHTMLを読み込んでブロックを作成するスクリプトを使うと、作成したブロックが削除される

## ブラウザサポート

`@burger-editor/runtime`が公開ページで使うWeb APIについて、Baselineと、未対応のブラウザでの動作をまとめる。Baselineは2026年12月時点の状態で、最新の状態は各リンク先のweb-featuresを参照。

BurgerEditorは対象ブラウザを定めていない。対象ブラウザは、サイトごとに決める。未対応のブラウザでの動作は、HTMLの仕様から推定したもので、各ブラウザで動作を確認した結果ではない。HTMLの仕様では、未知の属性は無視される。そのため、`command`に対応していないブラウザでは、ボタンを押しても何も起こらない。

| 機能                                                                                                                                                    | 使う場所                                             | Baseline                 | 未対応のブラウザでの動作                                                                                                                                                                                                                                |
| ------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Invoker Commands API](https://web-platform-dx.github.io/web-features-explorer/features/invoker-commands/)（`button`の`command`属性と`commandfor`属性） | 画像のポップアップの開閉                             | Newly available（2025）  | 画像のボタンは通常のボタンになり、押しても何も起こらない。ポップアップは開かず、画像は拡大されない。ページのほかの部分には影響しない                                                                                                                    |
| [`dialog[closedby]`](https://web-platform-dx.github.io/web-features-explorer/features/dialog-closedby/)                                                 | 画像のポップアップを閉じる操作の制限                 | Newly available（2026）  | 属性は無視され、モーダルの`dialog`のデフォルト（`closerequest`）の動作になる。[画像のポップアップを閉じる操作](#画像のポップアップを閉じる操作)の表を参照                                                                                               |
| `<dialog>`と`showModal()`                                                                                                                               | 画像のポップアップ本体                               | Widely available（2022） | `dialog`に対応していないブラウザでは、ランタイムが追加した`dialog`（複製した画像と閉じるボタン）が非表示にならず、ページの中に表示される。公開ページのCSSに、`dialog`のルールはない。古いブラウザを対象にしない限り、`dialog`全体のポリフィルは必要ない |
| ESモジュールと最新の構文                                                                                                                                | 配布ファイル（`vite.config.ts`の`target: 'esnext'`） | 該当なし                 | 配布ファイルの構文は、古いブラウザ向けに変換していない。古いブラウザを対象にする場合は、サイトのビルドで変換する                                                                                                                                        |

カルーセルの表示には、CSSを使う。CSSのブラウザサポートは、[`@burger-editor/css`のブラウザサポート](../css/docs/browser-support.md)を参照。

### 画像のポップアップを閉じる操作

`dialog`の`closedby`属性は、`imageModal.closedby`で指定する。デフォルト値は`any`。

| `closedby`       | Esc      | 背景のクリック | 閉じるボタン |
| ---------------- | -------- | -------------- | ------------ |
| `any`（対応）    | 閉じる   | 閉じる         | 閉じる       |
| `any`（未対応）  | 閉じる   | 閉じない       | 閉じる       |
| `closerequest`   | 閉じる   | 閉じない       | 閉じる       |
| `none`（対応）   | 閉じない | 閉じない       | 閉じる       |
| `none`（未対応） | 閉じる   | 閉じない       | 閉じる       |

「対応」と「未対応」は、ブラウザが`closedby`に対応しているかどうかを示す。「未対応」の行は仕様から推定したもので、ブラウザで動作を確認した結果ではない。`closedby="none"`の「Escでも閉じない」動作は、未対応のブラウザでは保証できない。

閉じるボタンは、Invoker Commands APIで動作する。ポップアップを開けるのはInvoker Commands APIに対応したブラウザだけなので、開いているポップアップの閉じるボタンは必ず使える。

### ポリフィルを使うとき

ランタイムはポリフィルを同梱せず、読み込みもしない。古いブラウザも対象にするサイトでは、必要な機能のポリフィルだけを、未対応のブラウザに限って、ランタイムの初期化より前に読み込む。クリックされたときに処理するポリフィルなら順序は必須ではないが、確実に動作するように、先に読み込む。

ポリフィルは、次の条件を満たすものを選ぶ。

- Invoker Commands APIのポリフィルは、`button[command="show-modal"|"close"]`と`commandfor`に対応していること。ランタイムは初期化のときに`dialog`を追加し、`commandfor`を設定するので、後から追加された`dialog`と`commandfor`にも対応している必要がある
- `dialog[closedby]`のポリフィルは、`any`の背景のクリックで閉じる動作と、`none`のEscで閉じない動作に対応していること。対応していない部分は、上の表の「未対応」の動作になる
- どちらのポリフィルも、アクセシビリティ（フォーカスの移動と復帰、Esc、閉じるボタンの操作）が、ブラウザの標準の動作と同じであること。ポリフィルごとに確認する

BurgerEditorは、特定のポリフィルを推奨せず、その動作も保証しない。

`@burger-editor/build`を使う場合は、`virtual:burger-editor/runtime`より前にポリフィルを読み込む。このモジュールは、インポートされるとすぐに初期化する（documentの読み込み中なら、`DOMContentLoaded`で初期化する）。

未対応のブラウザだけで読み込むには、条件で分岐できる動的な`import()`を使う。静的な`import`は、条件で分岐できない。静的な`import`をランタイムの前に書いても順序は保てるが、対応しているブラウザにもポリフィルが配信される。

次の例は、トップレベルの`await`を使う。そのため、モジュールとして読み込むスクリプトで、ビルドのターゲットがトップレベルの`await`に対応している場合にのみ動作する。

```ts
// 機能検出：対応しているブラウザでは何も読み込まない
if (!('commandForElement' in HTMLButtonElement.prototype)) {
	await import('your-invoker-commands-polyfill');
}
if (!('closedBy' in HTMLDialogElement.prototype)) {
	await import('your-dialog-closedby-polyfill');
}

// ポリフィルの後でランタイムを読み込む（このモジュールが初期化まで行う）
await import('virtual:burger-editor/runtime');
```

`initBurgerEditorRuntime()`を自分で呼び出す場合も、その前にポリフィルを読み込む。対象ブラウザが対応したら、この分岐を削除すれば、ポリフィルを取り除ける。ランタイム側の変更は必要ない。

## ライセンス

MIT
