# `@burger-editor/frozen-patty`

[![npm version](https://badge.fury.io/js/@burger-editor%2Ffrozen-patty.svg)](https://badge.fury.io/js/@burger-editor%2Ffrozen-patty)

HTMLとJSONを相互に変換する軽量なライブラリ。テンプレートエンジンは使わない。HTMLの要素とJSONのキーの対応は、要素の`data-field`属性で指定する。

BurgerEditorがコンテンツのデータの読み書きに使っているが、エディタやランタイムがなくても単独で使える。既存のHTMLに`data-field`属性を付けるだけで、HTMLからJSONを抽出することも、JSONの値をHTMLに反映することもできる。

## インストール

```sh
yarn add -D @burger-editor/frozen-patty
```

## 関連パッケージ

| パッケージ              | 関係                                   | 使い分け                                                                                                   |
| ----------------------- | -------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `@burger-editor/core`   | 依存元（`core`が`frozen-patty`を使う） | ブロックの構造やエディタエンジンが必要なら`core`を使う。HTMLとJSONの変換だけなら、このパッケージだけでよい |
| `@burger-editor/client` | 間接的な依存元（`core`を通して使う）   | ブラウザの編集UIが必要な場合だけ使う                                                                       |
| `@burger-editor/blocks` | 間接的な依存元（`core`を通して使う）   | 標準アイテムのHTMLとJSONの変換に、このパッケージが使われる                                                 |

## 使い方

### HTML → JSON

```ts
import frozenPatty from '@burger-editor/frozen-patty';

frozenPatty('<div data-field="text">value</div>').toJSON();
// => { text: 'value' }

frozenPatty('<a href="http://localhost" data-field="href:href">link</a>').toJSON();
// => { href: 'http://localhost' }

frozenPatty('<div data-bge="text">value</div>', { attr: 'bge' }).toJSON();
// => { text: 'value' }
```

### JSON → HTML

```ts
const html = `
	<div>
		<h1 data-field="title">Old Title</h1>
		<p data-field="description">Old description</p>
		<a data-field="link:href" href="#">Click here</a>
	</div>
`;

frozenPatty(html)
	.merge({
		title: 'New Title',
		description: 'New description',
		link: 'https://example.com',
	})
	.toHTML();
```

## `data-field`属性の書き方

`data-field`属性には、JSONのキー（フィールド名）と、対応させる要素の内容または属性を書く。属性の名前は、`attr`オプションで変更できる。

### 構文

| 形式                            | 対応する値                                                                                                                         | 例                                                               |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `data-field="name"`             | 要素の内容（`innerHTML`）。フォーム要素では`value`                                                                                 | `<div data-field="title">T</div>`                                |
| `data-field="name:attr"`        | `attr`属性の値                                                                                                                     | `<a data-field="link:href" href="/">…</a>`                       |
| `data-field=":attr"`            | `attr`属性の値。属性名をフィールド名に使う省略記法。ハイフンを含む属性名は、キャメルケースのキーになる（`:data-kind`は`dataKind`） | `<a data-field=":href" href="/">…</a>`                           |
| `data-field="f1:a1, f2:a2"`     | 1つの要素に対する複数のフィールド。カンマで区切る                                                                                  | `<a data-field="link:href, tip:title">…</a>`                     |
| `data-field="name:attr:string"` | `attr`属性の値。`typeConvert`を有効にしても変換せず、書かれたとおりの文字列で読み取る                                              | `<div data-field=":label:string" data-field-label="1.50"></div>` |

`data-field=":foo"`の`foo`というプロパティが要素にない場合は、代わりに`data-field-foo`属性を参照する。対応するHTMLの属性がない値を、要素に保存するときに使う（例：`<div data-field=":foo" data-field-foo="bar"></div>`）。`merge()`で値を書き込めるのは、`data-field-foo`属性がすでに要素にある場合だけである。

自由に入力された文字列（名前など）を属性に保存するときは、`:string`を付ける。付けないと、`typeConvert`が`"1.50"`を`1.5`に、`"null"`を`null`に、同じオリジンのURLをパスに変換する。型として指定できるのは`string`だけで、ほかの値を指定するとエラーになる。

### 特別な属性名

| 属性名 | 対応する値                                                                                               |
| ------ | -------------------------------------------------------------------------------------------------------- |
| `text` | 要素のテキスト（HTMLタグを除いた文字列）                                                                 |
| `html` | 要素の`innerHTML`                                                                                        |
| `node` | 要素のタグ名。適用すると要素そのものが置き換わるので、元の要素への参照とイベントハンドラは引き継がれない |

### 配列のフィールド（`data-field-list`）

```html
<ul data-field-list>
	<li data-field="items">Item 1</li>
	<li data-field="items">Item 2</li>
</ul>
```

- 抽出するときは、同じフィールド名の値を配列にまとめる
- 適用するときは、最初の要素をテンプレートにして、配列の長さの分だけ要素を生成する。元の要素は、すべて生成した要素に置き換わる（`picture`では、最後の要素をテンプレートにする。後述）

### 入れ子のリスト

`data-field-list`の項目の中に`data-field-list`があると、内側のリストのフィールドは、外側の項目ごとの配列をまとめた配列になる。

```html
<div data-field-list>
	<section>
		<p data-field="title">A</p>
		<ul data-field-list>
			<li data-field="label">a1</li>
			<li data-field="label">a2</li>
		</ul>
	</section>
	<section>
		<p data-field="title">B</p>
		<ul data-field-list>
			<li data-field="label">b1</li>
		</ul>
	</section>
</div>
```

抽出の結果：

```json
{ "title": ["A", "B"], "label": [["a1", "a2"], ["b1"]] }
```

- 内側のリストに値がない外側の項目は、`[]`になる。後の項目の位置はずれない
- 入れ子の深さに制限はない（3段なら、配列の中の配列の中に、さらに配列が入る）
- 適用するときは、外側の項目ごとに、対応する配列を内側のリストに渡す。`merge()`に一部のキーだけを渡した場合、残りのキーには現在のHTMLから読み取った値を使うので、内側のリストの値は変わらない
- 同じキーを異なる深さで使うことと、同じ階層の複数のリストで内側のキーを共有することには対応していない。適用するときに区別できず、元のHTMLに戻らないためである

### `picture`要素の特別な処理

`picture`では、HTMLの要素の順序と配列の順序が逆になる。HTMLの仕様では`source`が先で`img`が最後だが、配列では`img`が先頭で、`source`が後になる。

```html
<picture data-field-list>
	<source
		data-field="path:srcset, :width, :media"
		srcset="/large.jpg"
		width="1200"
		media="(min-width: 1000px)" />
	<source
		data-field="path:srcset, :width, :media"
		srcset="/medium.jpg"
		width="800"
		media="(min-width: 600px)" />
	<img
		data-field="path:src, :alt, :width, :media"
		src="/default.jpg"
		alt="代替"
		width="400" />
</picture>
```

抽出の結果：

```json
{
	"path": ["/default.jpg", "/medium.jpg", "/large.jpg"],
	"alt": ["代替"],
	"width": [400, 800, 1200],
	"media": [null, "(min-width: 600px)", "(min-width: 1000px)"]
}
```

`img`にない属性（この例では`media`）は、`null`になる。`img`の`data-field`にも`:media`を書かないと、`null`が入らず、配列の位置がずれる。

適用するときは、配列の位置に合わせて、要素と属性を次のように変換する。`data-field`の値も、生成する要素に合わせて変更する（`img`は`path:src, …`、`source`は`path:srcset, …`）。

| 配列の位置 | 生成する要素 | DOMでの位置                   | 属性の変換                                                                                                                          |
| ---------- | ------------ | ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `0`        | `img`        | 末尾                          | `srcset`を`src`に変更する。`sizes`のバインドと、静的な`media`、`type`を削除する                                                     |
| `1`以降    | `source`     | `img`の前（配列とは逆の順序） | `src`を`srcset`に変更する。`alt`と`loading`のバインドと、静的な`img`専用の属性（`alt`、`src`、`loading`、`decoding`など）を削除する |

- テンプレートにする要素は、DOMの末尾の要素（配列の先頭に対応する`img`）である。`source`には`alt`と`loading`のバインドがないので、`source`をテンプレートにすると、保存したHTMLにもう一度`merge()`したときに、`img`の`alt`と`loading`が失われる
- テンプレートの静的な属性（バインドされていない属性）は、生成する要素に引き継がれる。ただし、生成する要素ではHTMLの仕様上無効になる属性を削除する（例：テンプレートの`img`にある静的な`alt`は、`source`には引き継がない）。保存済みのHTMLに無効な属性がある場合も、もう一度`merge()`すると削除される
- リストの項目の中にある`picture`（入れ子のリスト）にも、同じ規則を適用する。外側の項目ごとの配列の先頭が`img`になる

## オプション

`frozenPatty(html, options)`の第2引数に指定する。

| オプション    | 型                   | デフォルト値 | 説明                                                                                             |
| ------------- | -------------------- | ------------ | ------------------------------------------------------------------------------------------------ |
| `attr`        | `string`             | `"field"`    | フィールドを指定する属性の名前（`data-`を除いた部分）。`"bge"`を指定すると、`data-bge`属性を使う |
| `typeConvert` | `boolean`            | `false`      | 値の型を自動で変換する（`"true"` → `true`、`"5"` → `5`、`"10.5"` → `10.5`）                      |
| `valueFilter` | `<T>(value: T) => T` | -            | 値を変換する関数。`merge()`と`toJSON()`で適用する。`toJSON(false)`では適用しない                 |
| `xssSanitize` | `boolean`            | `true`       | HTMLを挿入するときに、XSS対策のサニタイズを適用する                                              |

### XSSサニタイズが除去する対象

`xssSanitize: true`（デフォルト）では、`frozenPatty()`に渡したHTMLと、`merge()`で反映する値から、次の要素と属性を除去する。信頼できない外部のデータを扱うときは、必ずデフォルトのまま使用すること。

#### 要素

次の要素は、中身ごと除去する。

```
script, style, template, object, embed, iframe, frame, frameset, applet, noscript, base
```

- 要素だけを取り除いて中身を残すことはしない。`<script>alert(1)</script>`の`alert(1)`も残らない
- `meta`は、`http-equiv`属性があるものだけを除去する
- `link`は、`itemprop`属性がないものと、`rel`属性があるもの（スタイルシートやリソースヒントの読み込み）を除去する。microdataの`<meta itemprop>`と`<link itemprop>`（`rel`なし）は残る
- SVGの`animate`、`set`、`animateMotion`、`animateTransform`は、`attributeName`が`href`（`xlink:href`も同じ）のものと、`on`で始まるものだけを除去する。`attributeName="opacity"`のような通常のアニメーションは残る
- 要素名の大文字と小文字は区別しない
- `:node`フィールドで、除去の対象になる要素に変更することはできない（元の要素が残る）。`meta`と`link`は、すべてのフィールドを適用した後に、もう一度判定する

#### 属性

- `on`と英字だけからなる名前のイベントハンドラ属性（`onclick`、`onerror`など）と、`manifest`属性。`one-time`のように、ハイフンを含む名前の属性は残る
- `href`、`src`、`action`、`formaction`、`xlink:href`、`poster`、`ping`、`cite`、`background`のうち、値が`javascript:`、`data:`、`vbscript:`で始まるURLのもの
  - URLパーサーと同じように、先頭の制御文字と空白、途中のタブと改行を無視して判定する（`java&#x09;script:`も除去する）
  - `ping`の値はURLのリストなので、先頭のURLだけを判定する
  - 例外として、`src`と`poster`の`data:image/png`、`jpeg`、`gif`、`webp`、`avif`（ラスター画像）は残る。SVGの`data:`は残らない

#### 解析の方法

HTMLは、スクリプトの実行もリソースの読み込みも起きない文書の中で、挿入先と同じ名前の要素の子として解析する。サニタイズは、結果が変わらなくなるまで繰り返す。5回繰り返しても結果が安定しない場合は、空文字列を返し、`console.warn`で警告を出力する。

`<`を含まない文字列は、解析せずにそのまま返す（`&lt;`のような文字参照は、テキストにしかならない）。

#### サニタイズだけを使う

サニタイズの関数は、`@burger-editor/frozen-patty/utils`からインポートできる。第2引数には、挿入先の要素か、その要素名を渡す。

```ts
import { sanitizeHtml } from '@burger-editor/frozen-patty/utils';

const cell = document.createElement('td');
cell.innerHTML = sanitizeHtml('<p onclick="x()">a</p>', cell); // '<p>a</p>'
```

## API

| メソッド            | 戻り値    | 説明                                                                                                                                    |
| ------------------- | --------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `merge(data)`       | `this`    | JSONの値をHTMLに反映する                                                                                                                |
| `toJSON(filtering)` | `object`  | HTMLからJSONを抽出する。`filtering`（デフォルトは`true`）を`false`にすると、`valueFilter`を適用しない。入れ子のリストは配列の配列になる |
| `toHTML()`          | `string`  | 結果をHTMLの文字列で返す                                                                                                                |
| `toDOM()`           | `Element` | 結果をDOM要素で返す                                                                                                                     |

## 要素の再生成に関する注意

`merge()`を呼び出すと、要素が新しく生成される。`toHTML()`と`toDOM()`の結果には、元の要素への参照も、JavaScriptで追加したイベントハンドラも引き継がれない。

```ts
const el = document.querySelector('.my-element');
el.addEventListener('click', handler);

const newHtml = frozenPatty(el.outerHTML).merge({ text: '新' }).toHTML();
el.outerHTML = newHtml; // この時点でhandlerは失われる
```

`node`は要素そのものを置き換えるので、影響が最も大きい。次のいずれかの方法で対処する。

- 適用した後に要素を取得し直し、イベントハンドラを登録し直す
- 親要素でイベントを受け取る（イベントの委譲）
- DOMの操作とイベントの管理を分けて設計する

## サブパスのエクスポート

| パス                                       | 説明                                                             |
| ------------------------------------------ | ---------------------------------------------------------------- |
| `@burger-editor/frozen-patty`              | 本体の`frozenPatty`関数                                          |
| `@burger-editor/frozen-patty/get-value`    | HTML要素からフィールドの値を取得する`getValue`                   |
| `@burger-editor/frozen-patty/set-value`    | HTML要素にフィールドの値を設定する`setValue`と`setContent`       |
| `@burger-editor/frozen-patty/parse-fields` | `data-field`属性の値を解析する`parseFields`                      |
| `@burger-editor/frozen-patty/utils`        | HTMLのサニタイズ、フィールドの定義の操作などのユーティリティ関数 |
| `@burger-editor/frozen-patty/types`        | TypeScriptの型定義                                               |

```ts
import { getValue } from '@burger-editor/frozen-patty/get-value';
import { setValue } from '@burger-editor/frozen-patty/set-value';
```

## ライセンス

Dual Licensed under MIT OR Apache-2.0
