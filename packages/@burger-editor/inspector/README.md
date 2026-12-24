# `@burger-editor/inspector`

BurgerEditorのHTMLを解析して検索するためのユーティリティ。スタイルオプション（CSS変数）の検索と、jsdomの要素の`style`を反復処理できるようにする関数を提供する。

## インストール

```sh
yarn add @burger-editor/inspector
```

## 使い方

```ts
import { scanHtmlFiles, parseSearchQuery } from '@burger-editor/inspector';

const params = parseSearchQuery('margin=normal');
const matches = await scanHtmlFiles('/path/to/documentRoot', params);
```

クエリーは`{カテゴリ}={値名}`の形式で書く。カテゴリと値名には、スタイルオプションのCSS変数`--bge-options-{カテゴリ}--{値名}`の名前に含まれるものを使う。

- `margin=normal`：`margin`の値名が`normal`のブロックを検索する（完全一致）
- `margin=*`：値名に関係なく、`margin`を指定しているブロックを検索する
- `margin=normal,large`：`margin`の値名が`normal`か`large`のブロックを検索する（OR検索）

複数のクエリーのすべてに一致するブロックを検索するとき（AND検索）は、`scanHtmlFilesWithMultipleQueries`を使う。

## jsdomの要素の`style`を反復処理する

jsdomの`CSSStyleDeclaration`は反復可能（iterable）ではないので、ブラウザと違い、`element.style`を`for...of`で処理できない。`proxyJsdomElementForIterableStyle`で要素をラップすると、ブラウザと同じように反復処理できる。

```ts
import { proxyJsdomElementForIterableStyle } from '@burger-editor/inspector';

const element = proxyJsdomElementForIterableStyle(jsdomElement);
for (const property of element.style) {
	console.log(property, element.style.getPropertyValue(property));
}
```

`@burger-editor/core`の`exportStyleOptions`は、`for...of`を使わずに`style`を読み取るので、jsdomの要素をそのまま渡せる。

## ライセンス

Dual Licensed under MIT OR Apache-2.0
