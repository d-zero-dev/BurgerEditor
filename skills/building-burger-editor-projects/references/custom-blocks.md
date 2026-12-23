# カスタムブロックとカスタムアイテムの追加

`data-bge`バインディングの記法、`createItem`のすべての引数、`BlockCatalog`・`CatalogItem`・`BlockDefinition`の型は、[`@burger-editor/core`のREADME](https://github.com/d-zero-dev/BurgerEditor/blob/dev/packages/@burger-editor/core/README.md)の「アイテム」と「カスタムブロックカタログ」を参照。この文書では、エージェント向けツールと組み合わせて作業するときに必要なことだけを説明する。

## `data-bge`の要点

フィールド名は、テンプレートではケバブケースで書く。保存データ（TypeScriptの型と、エージェント向けツールの`data`）ではキャメルケースになる（`image-url` ↔ `imageUrl`）。`@burger-editor/frozen-patty`が自動で変換するので、キャメルケースの名前を`data-bge`に直接書いても、そのキーにはならない。データのキーが想定と違うときは、`data-bge`のフィールド名（ケバブケース）を確認する。

| 記法                      | 意味                                      |
| ------------------------- | ----------------------------------------- |
| `data-bge="field"`        | 要素の内容（`innerHTML`）にバインドする   |
| `data-bge="field:attr"`   | 属性にバインドする                        |
| `data-bge=":attr"`        | フィールド名と属性名が同じ場合の省略記法  |
| `data-bge="f1:a1, f2:a2"` | 1つの要素に複数のフィールドをバインドする |

`attr`に指定した`text`・`html`・`node`は、特別な値として扱われる。

## 定義したブロックの確認

ブロックを追加・変更したら、`editing-burger-editor-pages`スキルで使うエージェント向けツールで、意図どおりに登録されていることを確認する。

```
catalog_list          // 新しいカテゴリとブロック名があることを確認する
catalog_get({ name }) // templateのitemsとデータのキーが想定どおりであることを確認する
```

エージェント向けツールとローカル開発サーバー（`bge`）が読み込むアイテムの定義は、標準アイテム（`@burger-editor/blocks`）だけである。独自のアイテムは、次のように扱われる。

- `item_list`の一覧に含まれず、`item_schema`に名前を渡すと`Unknown item`エラーになる
- `catalog_get`の`template`には、独自のアイテムのデータのキーが含まれない（カタログの定義の`data`に書いたキーを除く）
- `block_insert`などで挿入しても、アイテムの中身は空になる

独自のアイテムを使うには、`@burger-editor/client`でエディタを組み込み、`createBurgerEditorClient()`の`items`に定義を渡す。

## カタログのカテゴリ名

`BlockCatalog`のキー（`config.catalog`のトップレベルのキー）は、そのままカテゴリの表示名になる。デフォルトのカタログでは日本語（「見出し」「基本ブロック」など）を使っているが、プロジェクトの言語の方針に合わせて変更してよい。`catalog_list`の戻り値の`category`は、このキーをそのまま返す。

## 既存のカタログの拡張

`config.catalog`を指定すると、カタログ全体が、指定した`BlockCatalog`に置き換わる。

デフォルトのカタログ（`@burger-editor/blocks`の`defaultCatalog`）に追加するだけなら、`defaultCatalog`をインポートし、スプレッド構文で展開して、新しいカテゴリやブロックを追加したオブジェクトを`config.catalog`に渡す。デフォルトのカタログを使用しない場合だけ、独自のオブジェクトをすべて定義する。
