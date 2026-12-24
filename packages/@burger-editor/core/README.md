# `@burger-editor/core`

[![npm version](https://badge.fury.io/js/@burger-editor%2Fcore.svg)](https://badge.fury.io/js/@burger-editor%2Fcore)

BurgerEditorのエディタエンジンと、ブロックのHTML構造の仕様を提供するコアパッケージ。特定のUIに依存しないので、UIを差し替えても、データの構造とブロックの仕様は変わらない。

DOM APIを使うため、Node.jsで使うときはDOMの実装が必要になる。`@burger-editor/file-io`をインポートすると、jsdomのDOMを使えるようになる。

## インストール

```sh
yarn add @burger-editor/core
```

## 関連パッケージ

| パッケージ                    | 関係                                           | 使い分け                                                                             |
| ----------------------------- | ---------------------------------------------- | ------------------------------------------------------------------------------------ |
| `@burger-editor/client`       | 依存元（`client`が`core`を使う）               | ブラウザの編集UIが必要なら`client`を使う。`core`だけを使う場合は、UIを自分で実装する |
| `@burger-editor/blocks`       | 依存元（`blocks`が`core`の`createItem`を使う） | 標準のブロックとアイテムを使うなら追加する。独自のアイテムだけなら不要               |
| `@burger-editor/migrator`     | 依存元（`migrator`が`core`を使う）             | v3のブロックのHTMLを生成するときに併用する                                           |
| `@burger-editor/frozen-patty` | 依存先                                         | `core`がHTMLとJSONの相互変換に使う。直接使う必要はない                               |

ブラウザに組み込むときは、通常は`client`、`blocks`、`core`の3つを使う。Node.jsだけでレンダリングするときなど、ブラウザ以外の環境では`core`を直接使う。

## ブロックのHTML構造

```html
<div data-bge-name="<ブロック名>" data-bge-container="<タイプ>:<オプション...>">
	<div data-bge-container-frame>
		<div data-bge-group>
			<div data-bge-item><!-- アイテム1 --></div>
			<div data-bge-item><!-- アイテム2 --></div>
		</div>
		<div data-bge-group>...</div>
	</div>
</div>
```

### 要素

| 属性                       | 役割                                                                                                           |
| -------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `data-bge-name`            | ブロック名。カタログで定義した`name`になる。値は動作に影響しない。**スタイルの指定には使わない**               |
| `data-bge-container`       | コンテナ。値でタイプ（`grid`・`inline`・`float`）とオプションを指定する                                        |
| `data-bge-container-frame` | コンテナフレーム。`grid`や`inline`などのレイアウトを適用する内側の要素                                         |
| `data-bge-group`           | グループ。ブロックメニューの「ブロック内に要素を追加」と「ブロック内の要素を削除」で、追加または削除される単位 |
| `data-bge-item`            | アイテム。編集できるコンテンツを包む要素                                                                       |

エディタエンジンがブロックとして扱うのは、上の階層構造をすべて満たす要素だけである。満たさない要素は、全体を`wysiwyg`アイテムに入れたブロックに置き換える。

### コンテナとコンテナフレームを分ける理由

CSSのコンテナクエリーは、コンテナ自身には適用できない（`cq*`単位も、コンテナ自身を基準にできない）。このため、CSSのコンテナにする外側の要素（コンテナ）と、`grid`や`inline`などのレイアウトを適用する内側の要素（コンテナフレーム）を分けている。コンテナには`container-name: bge-container`を指定している。

## `data-bge-container`の値

値はコロンで区切り、先頭にタイプを、その後にオプションを書く。

### `grid`

コンテナフレームに`display: grid;`を適用する。

| オプション  | 効果                                                                  |
| ----------- | --------------------------------------------------------------------- |
| `1`〜`5`    | 列数を固定する（`grid-template-columns: repeat(N, minmax(0, 1fr));`） |
| `auto-fit`  | 列数を自動で調整する（空のトラックを折りたたむ）                      |
| `auto-fill` | 列数を自動で調整する（空のトラックを残す）                            |

例：`grid:3`、`grid:auto-fit`、`grid:auto-fill:ul`

### `inline`

コンテナフレームに`display: flex;`を適用する。

| オプション       | 適用するCSS                       |
| ---------------- | --------------------------------- |
| `center`         | `justify-content: center;`        |
| `start`          | `justify-content: start;`         |
| `end`            | `justify-content: end;`           |
| `between`        | `justify-content: space-between;` |
| `around`         | `justify-content: space-around;`  |
| `evenly`         | `justify-content: space-evenly;`  |
| `align-center`   | `align-items: center;`            |
| `align-start`    | `align-items: start;`             |
| `align-end`      | `align-items: end;`               |
| `align-stretch`  | `align-items: stretch;`           |
| `align-baseline` | `align-items: baseline;`          |
| `wrap`           | `flex-wrap: wrap;`                |
| `nowrap`         | `flex-wrap: nowrap;`              |

例：`inline:between:wrap`

### `float`

先頭のグループに`float`を適用し、テキストを回り込ませる。

| オプション | 適用するCSS            |
| ---------- | ---------------------- |
| `start`    | `float: inline-start;` |
| `end`      | `float: inline-end;`   |

### 共通オプション

次のオプションは、どのタイプにも指定できる。

- `ul`か`ol`を指定すると、`[data-bge-container-frame]`の要素が`ul`か`ol`に、`[data-bge-group]`の要素が`li`になる。指定しない場合は、どちらも`div`になる
- `immutable`を指定すると、グループを追加・削除できなくなる。`grid`では、列数も変更できなくなる

### `auto-fit`と`auto-fill`の折り返し基準幅

折り返し基準幅は、ブロックのスタイルオプション`_grid_repeat-min-inline-size`で選ぶ。`general.css`では、`small`（150px）、`medium`（300px、デフォルト）、`large`（500px）を宣言している。プロジェクトのCSSで変数を宣言すると、選択肢を追加できる。

```css
[data-bge-container] {
	--bge-options-_grid_repeat-min-inline-size--x-small: 100px;
}
```

保存済みの`grid`のブロックには、`data-bge-container`の値に`--large`のような選択肢の名前を含むものがある。`exportStyleOptions`は、この名前も同じカテゴリの値として読み取る。

### リンクエリア

ブロックオプションダイアログの「リンクエリア機能を有効にする」を選ぶと、各グループに`data-bge-linkarea`属性が付く。グループ全体をリンクエリアとして扱うための属性で、CSSとJavaScriptから参照できる。`data-bge-container`の値には含まれない。

## アイテム

### `data-bge`バインディング

アイテムのテンプレート（`template`のHTML）とデータは、`data-bge`属性でバインドする。編集UIは`Editor`（Reactコンポーネント）で実装し、`data-bge`バインディングは使わない。

フィールド名は、テンプレートではケバブケースで書く。TypeScriptの型ではキャメルケースになり、自動で変換される（例：`image-url` ↔ `imageUrl`）。

| 記法                      | 意味                                      |
| ------------------------- | ----------------------------------------- |
| `data-bge="field"`        | 要素の内容（`innerHTML`）にバインドする   |
| `data-bge="field:attr"`   | `attr`属性にバインドする                  |
| `data-bge=":attr"`        | フィールド名と属性名が同じ場合の省略記法  |
| `data-bge="f1:a1, f2:a2"` | 1つの要素に複数のフィールドをバインドする |
| `data-bge-list`（親要素） | 子要素を、配列の長さの分だけ生成する      |

`data-bge-list`を付けた`picture`要素では、配列の先頭（インデックス0）が`img`に、インデックス1以降が`source`になる（詳細は[frozen-pattyのREADME](../frozen-patty/README.md#picture要素の特別な処理)）。`source`には`alt`属性と`loading`属性を指定できないので、この2つは常に`img`（インデックス0）だけに適用される。

`field:attr`の`attr`には、次の特別な値も指定できる。

| 値     | 効果                                    |
| ------ | --------------------------------------- |
| `text` | テキストとして設定する（`textContent`） |
| `html` | HTMLとして設定する（`innerHTML`）       |
| `node` | 要素のタグ名を変更する                  |

最小限の例：

```tsx
import { TextField } from '@burger-editor/client/ui';
import { createItem } from '@burger-editor/core';

export default createItem<{
	href: string;
	imageUrl: string;
	imageAlt: string;
	text: string;
}>({
	version: '1.0.0',
	name: 'card-link',
	template: `
		<a data-bge=":href">
			<img data-bge="image-url:src, image-alt:alt" />
			<span data-bge="text"></span>
		</a>
	`,
	style: '',
	Editor({ state, setState }) {
		return (
			<>
				<TextField
					label="リンク先"
					value={state.href ?? ''}
					onChange={(href) => setState({ ...state, href })}
				/>
				<TextField
					label="テキスト"
					value={state.text ?? ''}
					onChange={(text) => setState({ ...state, text })}
				/>
			</>
		);
	},
});
```

`Editor`のpropsは、`state`、`setState`、`item`の3つである。`engine`と`config`はpropsに含まれないので、`@burger-editor/client/ui`の`useEngine()`で取得する（`config`は`useEngine().config`）。

フォームには、同じ`@burger-editor/client/ui`の`TextField`、`SelectField`、`Checkbox`などのコンポーネントを使える。ボタンの動作は、必ずInvoker Commands API（`command`属性と`commandfor`属性）で指定し、clickハンドラは使わない。

### `createItem`の引数

`version`、`name`、`template`、`style`は必須で、ほかは省略できる。

| プロパティ          | 型                                    | 役割                                                                                            |
| ------------------- | ------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `version`           | `string`                              | アイテムのバージョン                                                                            |
| `name`              | `string`                              | アイテムの一意な名前                                                                            |
| `template`          | `string`                              | 表示用のHTMLテンプレート（`data-bge`バインディングを使う）                                      |
| `style`             | `string`                              | アイテム専用のCSS                                                                               |
| `Editor`            | Reactコンポーネント                   | 編集UI。入力値を`state`で管理するフォーム                                                       |
| `toEditorState`     | `(data, config) => E`                 | エディタを開くときに、保存データをエディタの状態に変換する純粋関数                              |
| `toItemData`        | `(state, config) => T`                | 保存するときに、エディタの状態を保存データに変換する純粋関数                                    |
| `normalizeItemData` | `(data, config) => Partial<T>`        | データからHTMLを生成する直前に、保存する値を正規化する関数                                      |
| `validateItemData`  | `(data, config) => readonly string[]` | `toItemData`を実行しない保存（エージェント向けツール）で、保存してはならない理由を返す関数      |
| `editorOptions`     | オブジェクト                          | 編集UI以外のフック。現在は、ブロックを追加できない理由を返す`isDisable(item): string`だけがある |

### アイテムのライフサイクル

1. `Item.create()`か`render()`がアイテムを作成し、初期データをテンプレートに反映する
2. エディタを開くと、UIが`engine.uiState.openItemEditor(item)`を呼び出す。`toEditorState(data, config)`で初期状態を求め、`Editor`をレンダリングする
3. 入力のたびに、`state`を更新する
4. 「決定」ボタンでフォームを送信すると、`toItemData(state, config)`で保存データを求め、`item.import(data)`でHTMLに反映して保存する

`toItemData`が例外をスローすると、編集内容は確定されない。ダイアログは開いたままで、エラーメッセージを表示する。必須の入力を検査するときは、`toItemData`で例外をスローする。`Editor`には同じ検査を書かない。

### 保存する値の正規化と検査

`toItemData`を実行するのは、編集UIでの保存だけである。エージェントによる書き込みと、保存済みのHTMLには実行しない。書き込みの方法によらず守る規則は、次の2つのフックに書く。

`normalizeItemData(data, config)`は、保存する値を正規化する。

- データからHTMLを生成する直前に実行する。対象は次のとおり
  - 編集UIでの保存（`item.import()`）
  - HTMLソースの編集の確定（`commitSourceEdit()`）
  - ブラウザに中継したエージェントの編集
  - `render()`
  - エージェントによるディスクへの書き込み
- `page_update`の`insert`と`replace`はHTMLを直接受け取るので、エージェント向けツールが、HTMLからアイテムのデータを読み取って適用する
- v3互換のツール（`migrator`の`createBlock`）では実行しない（v3のテンプレートは`<source>`を生成しない）
- 正規化した値にもう一度適用しても、結果が変わらないようにする（冪等性）。例外はスローしない。変更が必要ないときは、同じオブジェクトを返す

`validateItemData(data, config)`は、保存してはならない理由の文を配列で返す。空の配列なら保存してよい。

- `normalizeItemData`の後に実行する。エージェント向けツールが、生成したHTMLからデータを読み取って呼び出し、理由があれば書き込みを拒否する
- 保存済みのHTMLは検査しない
- Node.jsで動作する純粋関数にし、例外はスローしない。Reactには依存させない。DOMが必要なときは、`@burger-editor/file-io`がNode.jsに用意するDOMの範囲で使う
- `toItemData`がスローする理由も同じ関数から取得すると、理由を2か所に書かずに済む

### 独自の書き込み処理のための関数

CMSの組み込みやエージェント向けツールのように、データからHTMLを独自に生成する処理では、次の関数を使う。編集UIでの保存と同じ処理を適用できる。

- `importItemHtml(html, newData, seed, config)`：`item.import()`と同じ手順でHTMLの文字列を更新し、新しいHTMLを返す。`Item`を作成せずに、アイテムのHTMLを書き換えるときに使う。手順は次のとおり
  1. 現在のHTMLからデータを読み取り、`newData`の値で上書きする
  2. `seed`の`normalizeItemData`を適用する
  3. データからHTMLを生成する
- `normalizeItemData(seed, data, config)`：`seed`の`normalizeItemData`を適用したデータを返す。`seed`が`null`か`undefined`のとき（定義のないアイテム）と、`seed`に`normalizeItemData`がないときは、データをそのまま返す
- `validateItemData(seed, data, config)`：`seed`の`validateItemData`を実行し、保存してはならない理由の文を配列で返す
- `validateItemHtml(html, seed, config)`：アイテムのHTMLからデータを読み取り、`validateItemData`を実行する。`seed`に`validateItemData`がないときは、データを読み取らずに空の配列を返す
- `withConfigDefaults(config)`：`Config`の必須のキーのうち、省略されたもの（値が`undefined`のもの）に空の値（`[]`、`''`、`null`）を設定する。デフォルト値は`render()`と同じである。エンジンを使わずにHTMLを生成する処理で、設定の一部だけから`Config`を作成するときに使う

`validateItemData`と`validateItemHtml`には、`normalizeItemData`を適用した後のデータとHTMLを渡す。

```ts
import { validateItemData } from '@burger-editor/core';

const reasons = validateItemData(
	items.image,
	{ node: 'a', href: 'https://example.com/', alt: [''] },
	config,
);
if (reasons.length > 0) {
	throw new Error(reasons.join(' '));
}
```

### `dangerouslySetInnerHTML`

アイテムのデータには、デフォルトでXSS対策のサニタイズを適用する（除去する対象は[frozen-pattyのREADME](../frozen-patty/README.md#xssサニタイズが除去する対象)を参照）。保存済みのHTMLからデータを読み取る`itemExport()`も、同じ規則でHTMLをサニタイズしてから値を読み取る。

データに`dangerouslySetInnerHTML: true`を含めると、そのアイテムのすべてのデータが、サニタイズされずに挿入される。

> **警告**：XSS攻撃の原因になり得る。信頼できる提供元のHTMLにのみ使用すること。

## カスタムブロックカタログ

ブロックカタログは、`BlockCatalog`、`CatalogItem`、`BlockDefinition`の3つの型で定義する。

| 型                | 役割                                                                             |
| ----------------- | -------------------------------------------------------------------------------- |
| `BlockCatalog`    | カタログ全体。ブロックをカテゴリごとにまとめる                                   |
| `CatalogItem`     | カタログに登録する1つのブロック。表示名（`label`）と定義（`definition`）からなる |
| `BlockDefinition` | ブロックの構造（コンテナ、グループ、アイテムの並び）と、カタログに表示する画像   |

アイテムは`createItem()`で作成する。標準アイテムは[`@burger-editor/blocks`](../blocks/)で提供している。型のフィールドは、型定義（`.d.ts`）を参照。

## エディタエンジン

```ts
import { BurgerEditorEngine } from '@burger-editor/core';
```

UIは、`BurgerEditorEngineOptions`の`view`と`defineCustomElement`で差し替えられる。ブラウザ用のUIは[`@burger-editor/client`](../client/)で提供している。

`view`（`BurgerEditorView`）は、エンジンがUIに実装を求める唯一のインターフェースである。`createAreaHost()`で編集エリアごとのホストUIを作成し、コンテンツを入れる`containerElement`だけをエンジンに返す。詳細は[ARCHITECTURE.md](../../../ARCHITECTURE.md)の「境界と責務」を参照。

`BurgerEditorEngineOptions`の`root`には、CSSセレクタ（`document.querySelector`で最初に一致した要素を使う）か`HTMLElement`を指定する。1つのdocumentに複数のエンジンを配置するときは、それぞれに別の要素を渡す。同じセレクタを渡すと、どちらのエンジンも同じ要素を使うことになる。

### `config`

`BurgerEditorEngineOptions`の`config`に指定する。

| プロパティ                 | 型                                                              | 用途                                                                                                                                                          |
| -------------------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `classList`                | `readonly string[]`                                             | 編集エリアのルート要素に付けるCSSクラス                                                                                                                       |
| `stylesheets`              | `readonly { readonly path: string; readonly layer?: string }[]` | 編集エリアに読み込むスタイルシート。`layer`でカスケードレイヤーを指定する                                                                                     |
| `sampleImagePath`          | `string`                                                        | サンプル画像のパス。アイテムのテンプレートの`%sampleImagePath%`と置き換わる                                                                                   |
| `sampleFilePath`           | `string`                                                        | サンプルファイルのパス。アイテムのテンプレートの`%sampleFilePath%`と置き換わる                                                                                |
| `googleMapsApiKey`         | `string \| null`                                                | Google MapsアイテムのAPIキー                                                                                                                                  |
| `mediaQueries`             | `readonly string[]`（省略可）                                   | 画像のメディアクエリーの候補（下の説明を参照）                                                                                                                |
| `itemOptions`              | `{ carousel?: { patterns? } }`（省略可）                        | 標準アイテムのオプション（下の説明を参照）                                                                                                                    |
| `experimental.itemOptions` | オブジェクト（省略可）                                          | アイテム別の実験的なオプション（今後、破壊的変更が入る可能性がある）。`wysiwyg.enableTextOnlyMode`、`button.kinds`、`button.beforeIcons`、`button.afterIcons` |

`mediaQueries`は、画像（`<picture>`の`<source>`）に付けるメディアクエリーの候補である。`core`は値を保持するだけで、標準の`image`アイテムと`carousel`アイテム（`@burger-editor/blocks`）が使う。

- 先頭の候補がデフォルト値になる。エージェントによる保存でも、空の`media`にはこの値を設定する
- アイテムは、候補の前後の空白を取り除く。空白だけの候補は除外し、重複は1つにまとめる
- 候補が残らないときは、`['(max-width: 767px)']`を使う

`itemOptions.carousel.patterns`は、カルーセルのパターンの配列である。要素には、`'native'`などの組み込みのパターン名か、`{ name, label, module?, useProps?, override? }`を指定する。各項目の意味は、[`@burger-editor/runtime`の`docs/carousel-patterns.md`](../runtime/docs/carousel-patterns.md#設定)を参照。

`core`は値を保持するだけで、標準の`carousel`アイテム（`@burger-editor/blocks`）が`name`・`label`・`useProps`を使う。`@burger-editor/local`は、ブラウザに送信する設定から`module`と`override`を除外する。

`button`と`wysiwyg`のオプションは、`experimental.itemOptions`にある。

### `CSS_LAYER`定数

`stylesheets`の`layer`に指定する、カスケードレイヤー名の定数。下にあるものほど優先順位が高い。

```ts
export const CSS_LAYER = {
	base: 'bge-component-bases', // ブロック共通のCSS（generalCSS）とアイテムのCSS
	components: 'bge-components', // ブロックコンポーネント
	ui: 'bge-ui', // UI（優先順位が最も高い）
} as const;
```

### 主なAPI

| 名前                        | 種別   | 役割                                                                                            |
| --------------------------- | ------ | ----------------------------------------------------------------------------------------------- |
| `BurgerEditorEngine`        | クラス | エディタエンジンの本体。特定のUIに依存しない                                                    |
| `BurgerEditorEngineOptions` | 型     | エンジンを初期化するときの引数                                                                  |
| `createItem`                | 関数   | アイテムの定義を作成する                                                                        |
| `render`                    | 関数   | ブロックのデータからDOM要素を生成する（編集機能なし）                                           |
| `exportStyleOptions`        | 関数   | コンテナの`style`属性と`data-bge-container`の値から、選択されているスタイルオプションを読み取る |
| `getCustomProperties`       | 関数   | documentのCSSから、スタイルオプションの選択肢を検出する                                         |
| `editorStylesheetTexts`     | 関数   | エンジンが編集エリアに読み込むCSSを、同じ順序と同じレイヤーで生成する                           |
| `NoEditableAreaError`       | クラス | 編集可能領域が見つからないことを表すエラー                                                      |
| ブロックを操作する関数      | 関数群 | HTML文字列に含まれるブロックの取得、挿入、置換、移動、複製、削除                                |
| Front Matterを扱う関数      | 関数群 | ページの先頭のFront Matterの解析とシリアライズ                                                  |
| HTMLの判定と更新をする関数  | 関数群 | HTML文書全体か断片かの判定、編集可能領域の内容の抽出と更新                                      |

シグネチャは、型定義（`.d.ts`）を参照。

## `render`（編集機能なしのレンダリング）

```ts
import { render } from '@burger-editor/core';

const el = await render(blockData, { items, config });
```

エディタエンジンを使わずに、ブロックのデータをDOM要素に変換する関数。

| 項目       | `render`                           | `BurgerEditorEngine` |
| ---------- | ---------------------------------- | -------------------- |
| 編集UI     | なし                               | あり                 |
| 用途       | プレビュー、静的生成、メールのHTML | コンテンツの編集     |
| 処理の負荷 | 軽い                               | 重い                 |

## `HealthMonitor`（サブパス：`@burger-editor/core/health`）

```ts
import { HealthMonitor } from '@burger-editor/core/health';
```

サーバーへの接続を定期的に確認し、オンラインとオフラインの切り替わりをコールバックで通知するユーティリティ。

| プロパティ    | 型                              | デフォルト           | 役割                                                          |
| ------------- | ------------------------------- | -------------------- | ------------------------------------------------------------- |
| `enabled`     | `boolean`                       | `false`              | 監視を有効にするか                                            |
| `interval`    | `number`（ミリ秒）              | `10000`              | 接続を確認する間隔                                            |
| `retryCount`  | `number`                        | `3`                  | オフラインと判定するまでに、連続して失敗する回数              |
| `checkHealth` | `(context) => Promise<boolean>` | 常に`true`を返す関数 | 接続を確認する関数。`true`を返すと、オンラインと判定する      |
| `onOffline`   | `(timestamp: number) => void`   | なし                 | オンラインからオフラインに切り替わったときに、1回だけ呼び出す |
| `onOnline`    | `(timestamp: number) => void`   | なし                 | オフラインからオンラインに切り替わったときに、1回だけ呼び出す |

## ライセンス

Dual Licensed under MIT OR Apache-2.0
