# `@burger-editor/runtime`

BurgerEditor で生成された HTML を、公開ページで動かすブラウザ用ランタイム。カルーセルを、カルーセルごとに保存されたパターンで初期化し、画像のポップアップ（Invoker Commands API ベースのモーダル）を付ける。アイテムの中に後から入った新しいブロック構造は取り除く。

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

`initBurgerEditorRuntime()`は、`root`の監視を始め（[アイテムに入ったブロック構造](#アイテムに入ったブロック構造)）、`root`の中のカルーセルと画像のポップアップを同期的に初期化して、ランタイムのハンドルを返す。DOM ができる前に呼ぶと何も見つからないので、読み込み中なら`DOMContentLoaded`を待つ。

| オプション          | 値                                                        | 既定値                                   |
| ------------------- | --------------------------------------------------------- | ---------------------------------------- |
| `root`              | `Document`・`Element`・`ShadowRoot`                       | `document`                               |
| `carousel.patterns` | カルーセルのパターンの配列（後述）                        | 実装のない`native`だけ                   |
| `imageModal`        | `false`で無効。`{ closeButtonLabel, closedby, selector }` | `true`（`closeButtonLabel`は`'閉じる'`） |

ハンドルは次のものを持つ。

- `root`: 管理する範囲。ハンドルはこの参照で見分ける
- `init(element)`: 後から`root`に足した内容を初期化する。初期化済みのものは飛ばす。`root`の外の要素を渡すと例外になる。まだ処理していない監視の通知を先に処理する。監視が取り除いた要素（とその中の要素）を渡したときは、何もしない
- `destroy()`: 初期化したものをすべて同期的に戻し、監視を止め、`root`を手放す。取り除いたブロック構造は戻さない。`root`を DOM から外した後でも使える

`getRuntimes()`は、この document で動いているランタイムのハンドルを配列で返す。別のバンドルが初期化したものと、この document の`ShadowRoot`を管理するものも含む。iframe の中のものは含まない。

### 管理する範囲

- 同じ範囲、またはその祖先・子孫を、2 つのランタイムが管理することはできない。後から呼んだ`initBurgerEditorRuntime()`は、何も変更せずに例外を投げる。別々のバンドルに入ったランタイムどうしでも同じ（document に置く共有レジストリで判定する）。共有レジストリの形式が違う版のランタイムが同じページにあると、`initBurgerEditorRuntime()`と`getRuntimes()`は例外を投げる
- `ShadowRoot`は、document とは別の範囲になる。document のランタイムは`ShadowRoot`の中を初期化しない。`ShadowRoot`の中で使う CSS は、利用者が用意する
- document につながっていない`root`は、例外になる。初期化した`root`を DOM の別の場所へ移すときは、移す前に`destroy()`し、移した後に初期化し直す

## アイテムに入ったブロック構造

公開ページの CSS は、コンテナ・グループ・アイテムが入れ子にならないことを前提にしている。アイテムの中にブロック構造が入ると、外側のブロックの CSS が当たり、列や並びが崩れる。ランタイムは`destroy()`するまで`root`を監視し、後からアイテム（`[data-bge-item]`）の中に入った新しいブロック構造を取り除いて、`console.error`で知らせる。監視を無効にするオプションはない。

ブロック構造は、`data-bge-container`・`data-bge-container-frame`・`data-bge-group`・`data-bge-item`のいずれかを持つ要素を指す。

- そういう要素が、アイテムの中に新しく追加された場合は、中身ごと取り除く。それを包む要素と、隣の内容は残る
- アイテムの中の要素に、これらの属性が追加された場合は、その属性だけを取り除く。要素は残る。値の変更は対象にしない

次のものは取り除かない。

- ページにあった内容を含む構造。スクリプトがアイテムの中へ移したブロックや、元からあった内容を包んだ新しい構造（`innerHTML`で書き直したものも含む）は、そのまま残して`console.error`で知らせる。表示していた内容を消さないため。残した構造には、外側のブロックの CSS が当たる
- 監視を始めた時点で入れ子になっていたものと、`init()`に渡した内容が、そのときに持っていた入れ子。スクリプトがアイテムの中で動かしても、`innerHTML`などで同じ場所に作り直しても残る。文字を変えて作り直したものや、その代わりに入れた構造は、区別できないので残して知らせる。複製して足したものや、`innerHTML +=`などで足した新しいブロックは、取り除く
- アイテムの外に追加されたブロックや、アイテムを含めて追加された内容の中の入れ子。後でアイテムの中で動かしても残る
- `root`の外のもの。document のランタイムは`ShadowRoot`の中を監視しない

事後の監視なので、次のことは保証しない。

- 挿入する前に止めることはできない。次の描画より前に取り除くが、挿入してから取り除くまでの間に行われたこと（スクリプトの実行や値の読み取りなど）は戻らない
- 取り除いた直後に同じ要素が入れ直されたときや、1 つのタスクで取り除いた回数が 1000 回に達したとき（構造を作り直すスクリプトがある場合など）は、取り除くのをやめて残し、知らせる。取り除き続けると、ページが固まるため
- React などが管理する DOM に、ブロック構造を作って入れる仕組みとは衝突する
- 公開ページで`bge-import`の中へ（または`bge-import`と置き換えて）HTML を読み込むスクリプトは、読み込んだブロックが取り除かれる。`bge-import`を含むコンテナごと置き換えるか、公開前に取り込んでおけば、影響を受けない

document の読み込み中に初期化したときは、パーサーが足す内容を取り除かないように、`DOMContentLoaded`から監視を始める。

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
- アイテムの中に後から入った新しいブロック構造を取り除くようになった（[アイテムに入ったブロック構造](#アイテムに入ったブロック構造)）。アイテムの中に HTML を読み込んでブロックを作るスクリプトは、作ったブロックが取り除かれる

## ブラウザサポート

`@burger-editor/runtime`が動かす公開ページの機能と、使う Web API の Baseline（2026-12 時点。最新は各リンク先の web-features を参照）は次のとおり。BurgerEditor は対象ブラウザを宣言せず、サイトが決める。**ここに書くのは、機能ごとの Baseline と、未対応のブラウザでの挙動**で、各ブラウザで動かして確かめた結果ではない。未対応の挙動は、HTML の仕様（未知の属性は無視される、ボタンの`command`は未対応なら何も起こさない）から導いたもの。

| 機能                                                                                                                                         | 使う場所                                       | Baseline                 | 未対応のブラウザでの挙動                                                                                                                                                                                                              |
| -------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Invoker Commands API](https://web-platform-dx.github.io/web-features-explorer/features/invoker-commands/)（`button[command]`/`commandfor`） | 画像のポップアップの開閉                       | Newly available（2025）  | 画像のボタンは普通のボタンで、押しても何も起こらず、ポップアップは開かない（画像は拡大されない）。ページの他の部分は壊れない                                                                                                          |
| [`dialog[closedby]`](https://web-platform-dx.github.io/web-features-explorer/features/dialog-closedby/)                                      | 画像のポップアップを閉じる操作の制限           | Limited availability     | 属性は無視され、モーダルの`dialog`の既定（`closerequest`）になる。下の表を参照                                                                                                                                                        |
| `<dialog>`/`showModal()`                                                                                                                     | 画像のポップアップ本体                         | Widely available（2022） | 古いブラウザを対象にしないかぎり、`dialog`全体の polyfill は要らない。`dialog`を知らないブラウザでは、runtime が足した`dialog`（複製した画像と閉じるボタン）が非表示にならず、ページ内に表示される。公開 CSS に`dialog`のルールは無い |
| ES モジュールと最新の構文                                                                                                                    | 配布物（`vite.config.ts`の`target: 'esnext'`） | —                        | 配布物は構文を下げていない。古いブラウザを対象にするなら、サイトのビルドで変換する                                                                                                                                                    |

カルーセルの表示は CSS が担う。[`@burger-editor/css`のブラウザサポート](../css/docs/browser-support.md)を参照。

### 画像のポップアップを閉じる操作

`closedby`は`imageModal.closedby`で指定する（既定は`any`）。

| `closedby`       | Esc        | 背景のクリック | 閉じるボタン |
| ---------------- | ---------- | -------------- | ------------ |
| `any`（対応）    | 閉じる     | 閉じる         | 閉じる       |
| `any`（未対応）  | 閉じる     | **閉じない**   | 閉じる       |
| `closerequest`   | 閉じる     | 閉じない       | 閉じる       |
| `none`（対応）   | 閉じない   | 閉じない       | 閉じる       |
| `none`（未対応） | **閉じる** | 閉じない       | 閉じる       |

閉じるボタンは Invoker Commands API で閉じるので、ポップアップが開いている（Invoker Commands API に対応している）ときは必ず使える。`closedby="none"`の「Esc でも閉じない」は、未対応のブラウザでは保証できない。

### polyfill を使うとき

runtime は polyfill を同梱せず、読み込みもしない。古いブラウザも対象にするサイトは、必要な機能だけを、**そのブラウザのときだけ**、**runtime の初期化より前に**読み込む。クリックのときに処理する polyfill なら順序は必須ではないが、確実にするため前に読み込む。polyfill に求める要件は次のとおり。

- Invoker Commands API: `button[command="show-modal"|"close"]`と`commandfor`に対応し、**runtime が後から足した`dialog`と`commandfor`にも効く**こと（runtime は初期化の時点で`dialog`を足し、`commandfor`を書く）
- `dialog[closedby]`: `any`の背景クリックと`none`の Esc の抑止に対応すること。対応しない部分は、上の表の「未対応」の挙動になる。表の「未対応」の行は仕様から導いたもので、ブラウザで確かめたものではない
- どちらも、アクセシビリティ（フォーカスの移動・復帰、`Esc`、閉じるボタンの操作）がネイティブと同じであることは、polyfill ごとに確かめる。BurgerEditor は特定の polyfill を勧めず、その動作を保証しない

読み込みの順序に注意する。`@burger-editor/build`の`virtual:burger-editor/runtime`は、import された時点で初期化を予約する（読み込み中なら`DOMContentLoaded`で実行）。polyfill は、対応していないブラウザのときだけ読み込みたいので、`import`を条件で分けられる動的な`import()`を使う（静的な`import`は条件で分けられない。無条件の静的な`import`を runtime の前に書けば、順序は保てるが、対応しているブラウザにも polyfill を配ることになる）。次の例はトップレベルの`await`を使うので、モジュールのスクリプトで、トップレベルの`await`を許すビルドの対象でのみ動く。

```ts
// 機能検出: 対応しているブラウザでは何も読み込まない
if (!('commandForElement' in HTMLButtonElement.prototype)) {
	await import('your-invoker-commands-polyfill');
}
if (!('closedBy' in HTMLDialogElement.prototype)) {
	await import('your-dialog-closedby-polyfill');
}

// polyfill のあとで runtime を読み込む（初期化はここで予約される）
await import('virtual:burger-editor/runtime');
```

`initBurgerEditorRuntime()`を自分で呼ぶ場合も、呼ぶ前に polyfill を読み込む。対象ブラウザが対応した時点で、分岐ごと消せば除去できる（runtime 側の変更は要らない）。

## ライセンス

MIT
