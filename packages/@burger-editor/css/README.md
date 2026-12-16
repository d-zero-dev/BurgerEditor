# @burger-editor/css

[![npm version](https://badge.fury.io/js/@burger-editor%2Fcss.svg)](https://badge.fury.io/js/@burger-editor%2Fcss)

BurgerEditor が生成する HTML 用のスタイルシートパッケージです。

## 公開ファイル

ビルド時に2つの CSS を出力します。

### `bge_style_default.css`（レイアウト）

レイアウトが書かれた CSS です。このファイルを直接変更することはおすすめしません。一部の値はカスタムプロパティ（CSS 変数）で上書きできます。

Vite や PostCSS などのビルドツールを使えば、パッケージ名から読み込めます。

```css
@import '@burger-editor/css';
```

baserCMS プラグインとして利用する場合、`setting.php`で`Bge.loadCSS.bge_style_default`を`false`にすると読み込まれなくなります。

#### カスタムプロパティ

- `--bge-grid-gap: 20px;`カラム間のマージン
- `--bge-column-margin-block-end: 20px;`レスポンシブレイアウトでカラムが落ちた時の下マージン
- `--bge-options-margin-normal: 1.5rem;`マージンのデフォルト値
- `--bge-options-margin-none: 0;`マージンの最小値（ブロックオプション）
- `--bge-options-margin-small: 1rem;`マージンの小さい値（ブロックオプション）
- `--bge-options-margin-large: 4rem;`マージンの大きい値（ブロックオプション）
- `--bge-options-bgcolor-gray: #efefef;`背景色のグレー（ブロックオプション）
- `--bge-options-bgcolor-blue: #d8f4ff;`背景色の青（ブロックオプション）
- `--bge-options-bgcolor-pink: #fee;`背景色のピンク（ブロックオプション）
- `--bge-options-border-bold: solid 5px currentcolor;`枠線の太い値（ブロックオプション）
- `--bge-options-border-thin: solid 1px currentcolor;`枠線の細い値（ブロックオプション）
- `--bge-options-border-dotted: dotted 1px currentcolor;`枠線の点線の値（ブロックオプション）
- `--bge-options-padding-with-border-or-bg: 1.5em;`ブロックオプションで背景色や枠線を使用した時のパディング
- `--bge-popup-max-inline-size: 95%;`画像タイプのポップアップで画像に使える最大の幅（CSS の長さ。`%`は画面に対する割合）
- `--bge-popup-max-block-size: 95%;`画像タイプのポップアップで画像に使える最大の高さ（CSS の長さ。`%`は画面に対する割合）

画像タイプの「クリックでポップアップ」の拡大表示（`<dialog class="bgt-popup">`）のスタイルもこのファイルに含まれます。このファイルを読み込まない場合は、`.bgt-popup`のスタイルを自前で用意してください。生成される要素とクラスの一覧は`@burger-editor/runtime`の README にあります。以前の`window.BgE.options.colorbox`（`maxWidth`/`maxHeight`）は無くなったので、上限は上記のカスタムプロパティで指定します。

#### サイトの CSS との優先順位

ブロックのルール（`[data-bgb]`の余白・`padding`・`border`・`background-color`など）は`:where()`で囲んであり、詳細度は 0 です。サイトの CSS は、属性セレクタ 1 つで上書きできます。

その代わり、サイトのリセット CSS が要素セレクタ（`div { margin: 0 }`など。詳細度 0,0,1）でマージンや`padding`を消していると、読み込み順に関係なく、ブロックのルールがリセットに負けます。ブロックの下の余白が 0 になり、ブロックオプションの背景色・枠線・`padding`も効きません。

リセット CSS は、サイトの CSS の中でカスケードレイヤー（`@layer`）に入れてください。レイヤーに属さないルールは、レイヤー内のルールより常に優先されるため、`bge_style_default.css`を`<link>`で読み込んだままでも、リセットに負けません。

```css
@layer reset {
	div,
	p,
	ul {
		margin: 0;
		padding: 0;
	}
}
```

Vite などのビルドツールを使う場合は、`@import`で`bge_style_default.css`もレイヤーに入れられます。リセットのレイヤーを先に宣言してください（後に宣言したレイヤーほど優先されます）。リセットをレイヤーに入れずに残すと、リセットがすべてのレイヤーに勝ちます。`bge_style_default.css`をほかに`<link>`などで読み込んでいる場合は、二重に読み込まないように外してください。

```css
@layer reset, bge, site;
@import 'reset.css' layer(reset);
@import '@burger-editor/css' layer(bge);
```

#### ルートの文字サイズを変えているサイト

`--bge-options-margin-*`の既定値は`rem`（ルートの文字サイズが基準）です。サイトの CSS が`html { font-size: 62.5% }`のようにルートの文字サイズを変えていると、ブロックの余白もその比率で小さくなります（ブラウザの既定の文字サイズが 16px のとき、`1.5rem`は 24px ではなく 15px になります）。

サイトに合う値で上書きしてください。本文の文字サイズを基準にしたい場合は`em`で指定します。値はブロック（`[data-bgb]`）で使われるときに計算されるため、`em`はブロックの文字サイズが基準になります。`bge_style_default.css`は`:root`で宣言しているので、`bge_style_default.css`より後に読み込む CSS に、同じく`:root`で書きます。

```css
:root {
	--bge-options-margin-small: 1em;
	--bge-options-margin-normal: 1.5em;
	--bge-options-margin-large: 4em;
}
```

### `bge_style.css`（コンテンツスタイルのサンプル）

コンテンツスタイルのサンプルです。テーマに合わせて上書きして使うことを想定しています（パッケージにも同梱されます）。

baserCMS プラグインとして利用する場合の読み込み優先順位:

1. テーマフォルダ: `webroot/theme/<テーマ名>/css/bge_style.css`
2. ウェブルート: `webroot/css/bge_style.css`
3. プラグインフォルダ: `Plugin/BurgerEditor/webroot/css/bge_style.css`

この優先順位を利用してスタイルを変更してください。

## ライセンス

Dual Licensed under MIT OR Apache-2.0
