# ブロックの作成方法

## `spec`の形式

`block_insert`・`block_replace`の`spec`と、`page_create`の`blocks`の要素は、次の形式である。

```ts
{
  catalog?: string;               // カタログにあるブロック名。その定義をテンプレートとして使う（推奨）
  name?: string;                  // catalogを使わずに、ブロック名を直接指定する
  containerProps?: {...};         // 省略するとテンプレートの値になる。指定すると全体を置き換える（マージしない）
  classList?: string[];
  style?: Record<string, string>;
  items?: [[{ name, data }, ...], ...];  // 2次元配列。外側がグループ、内側がアイテム
}
```

`spec`は自分で作成せず、`catalog_get({ name })`が返す`template`を使用する。これが最も安全な方法である。`template`の`items`は`{ name, data }`の形式に展開されていて、すべてのデータのキーを含む。カタログの定義の`data`にあるキーにはその値が、ほかのキーには空文字列が設定されているので、値だけを書き換える。

```jsonc
// h2ブロックのtemplateの例
{
	"catalog": "h2",
	"containerProps": { "immutable": true },
	"items": [[{ "name": "title-h2", "data": { "titleH2": "" } }]],
}
```

## データのキー

アイテムのデータのキーは、テンプレートのHTMLにある`data-bge="xxx-yyy"`のフィールド名を、`frozen-patty`がキャメルケースに変換したものである（`xxx-yyy` → `xxxYyy`、`abc` → `abc`）。レンダリング済みのテキストからキーを推測しない。見た目が同じでも、プロジェクトによって、アイテムの種類やデータの形式が異なることがある。

キーは、次のどちらかの方法で確認する。

- 類似のブロックがページにすでにある場合は、`block_get({ path, target, readToken })`の`data.items[グループ][アイテム].data`で、実際のキーを確認する
- ない場合は、`item_schema({ name })`の`dataKeys`（キャメルケースに変換済みの配列）で確認する

| アイテム名 | データのキーの例                                                                                                       |
| ---------- | ---------------------------------------------------------------------------------------------------------------------- |
| `title-h2` | `titleH2`                                                                                                              |
| `title-h3` | `titleH3`                                                                                                              |
| `wysiwyg`  | `wysiwyg`（値はHTMLの文字列）                                                                                          |
| `image`    | `alt, aspectRatio, caption, command, height, href, loading, media, node, path, scale, scaleType, style, target, width` |
| `button`   | `link, target, kind, beforeIcon, afterIcon, text, subtext`                                                             |

`button`のように、見た目は単純でも、データの形式を見た目から推測できないアイテムがある。判断できないときは、必ず`item_schema`で確認する。

## `carousel`のデータ

### スライドごとのキー

`caption`・`style`・`node`・`href`などのスライドごとのキーは、スライド1枚につき1つの要素がある配列になる。

画像のキー（`path`・`alt`・`width`・`height`・`loading`・`media`）では、その要素がさらに配列になる。スライドの`<picture>`が、`image`と同じ画像のリストだからである。並びも`image`と同じで、0番目が`<img>`、1番目以降が`<source>`になる。

```jsonc
// 1枚目のスライドは画像2枚、2枚目のスライドは画像1枚
{
	"path": [["/pc1.png", "/sp1.png"], ["/pc2.png"]],
	"alt": [["説明1"], ["説明2"]],
}
```

- 入れ子にしない`path: ["/a.png", "/b.png"]`は、2枚のスライドに画像が1枚ずつあるものとして扱われる。2枚目の画像をSP用にする場合は、必ず入れ子の配列で書く
- **すべてのキーで、外側の配列の長さ（スライドの数）を統一する**。短い配列の足りない位置には、スライドのデフォルト値が入る（`path`と`alt`は空になる）。`slideLabel`だけは異なる（後述）
- スライドは1枚以上必要である
- `item_update`で書き込む前に、`item_schema`の`template`で`data-bge-list`の入れ子を確認し、現在のデータで各配列の長さを確認する

`slideLabel`は、キャプション（空の場合は`alt`）から算出される値である。エディタで保存すると再計算されるが、`item_update`では再計算されない。`item_update`でスライドを追加するときは、`slideLabel`もほかのキーと同じ長さにし、追加したスライドのキャプション（空の場合は`alt`）を書く。短いままだと、足りない位置に0番目のスライドの名前が入る。

### 全体の設定

カルーセル全体の設定のキーには、配列ではなく1つの値を指定する。

| キー             | 値                                                                                                                                            |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `pattern`        | カルーセルの動作の種類。プロジェクトの設定の`itemOptions.carousel.patterns`にある名前を指定する。空にすると、設定の先頭のパターンが記録される |
| `autoplay`       | 真偽値                                                                                                                                        |
| `loop`           | `"none"`・`"infinite"`・`"rewind"`のいずれか                                                                                                  |
| `slidesPerView`  | 1以上の数（小数も指定できる）                                                                                                                 |
| `slidesPerMove`  | 1以上の整数                                                                                                                                   |
| `accessibleName` | 文字列                                                                                                                                        |

指定したパターンの`useProps`にない設定は、書いてもエラーにならず、保存するときにテンプレートの値に戻る。デフォルトのパターンの`native`では、書いた値が残るのは`slidesPerView`だけである。書いた値が残っていないときは、`item_schema`ではなく、プロジェクトの設定の`useProps`を確認する。`pattern`が設定にない名前の場合は、どの設定も戻らない。

## リンク・ポップアップ・スライドの名前

`alt=""`は装飾的な画像を表し、支援技術に無視される。このため、リンクやボタンの中の画像で`alt`を空にすると、リンクやボタンの名前がなくなる。

編集画面の「決定」は、このような入力を拒否する。`item_update`・`block_insert`・`block_replace`・`page_create`・`page_update`も、同じ理由で`invalid`エラーを返し、何も書き込まない。`page_update`では、1つでも拒否されると、すべての操作が書き込まれない。

- エラーメッセージには、どのアイテム（`carousel`ではどのスライド）に何が不足しているかが書かれている。何も書き込まれていないので、データを修正して、そのまま再実行する
- 検査の対象は、書き込むアイテムだけである。保存済みの別のブロックに名前のないものがあっても、エラーにならない

次の規則に従ってデータを書く。

- `image`に`href`を指定する場合と、`node: "button"`と`command: "show-modal"`の両方を指定してポップアップにする場合は、リンク先や動作が分かる`alt`を必ず書く
- ポップアップになるのは、`node: "button"`と`command: "show-modal"`を両方指定した場合だけである。ポップアップでない画像は、`href`があればリンクになり、なければ通常の画像になる。`node`・`command`・`target`は、保存する前にこの規則に合わせて修正される（`node: "button"`だけを指定した画像や、`href`が空の`a`は、通常の画像になる）
- `carousel`では、すべてのスライドに`caption`か`alt`のどちらかを必ず書く。リンクかポップアップのスライドには、`alt`を書く
- `path`だけを増やす`item_update`は、追加したスライドに名前がないので拒否される。`alt`か`caption`も同じ長さで書く

## 2枚目以降の画像の`media`

`image`の2枚目以降の画像（SP用の画像など）には、`media`を必ず書く。`<source>`の`media`が空だと、どの画面幅でも条件に一致するので、PCの画面幅でも2枚目が表示される。

`item_update`・`block_insert`・`block_replace`・`page_create`・`page_update`は、空の`media`に、設定の`mediaQueries`の先頭の値（省略時は`(max-width: 767px)`）を自動的に設定する。`page_update`の`insert`と`replace`では、渡したHTMLに含まれるアイテムを読み取って設定する。ただし、適切な`media`を自分で判断して書くほうがよい。

`carousel`のスライドに2枚目の画像（`path[i][1]`）を書くときも、同じ理由で`media[i][1]`を書く。空の場合は、同じデフォルト値が設定される。

## 組み込みのカタログにあるブロック

組み込みのカタログには、次の名前のブロックがある。

`h2` `h3` `wysiwyg` `image` `carousel` `disclosure` `table` `youtube` `image-text` `text-image-text` `text-float-image-end` `text-float-image-start` `text-start-image-end` `image-start-text-end` `button` `file` `content-navigation` `google-maps` `hr`

プロジェクトの設定で、別のカタログに置き換えている場合がある。必ず`catalog_list`で、実在するブロックを確認する。`catalog_list`の戻り値にはカテゴリ名も含まれる。カテゴリ名は、日本語（「見出し」「基本ブロック」など）で定義されていることが多い。

## `page_blocks`の絞り込み

2回目の呼び出しでは、`filter: { text, regex, blockName, itemName, headingLevel }`と`range: { from, to }`を任意で指定できる。ほかに検索の手段はない。候補が複数残る場合は、一覧を読んで判断するか、ユーザーに質問する。

1回目の応答の`recommendation`が`filter-first`の場合（ブロックの数が多いページ）は、すべてのブロックを取得する前に、`filter`や`range`での絞り込みを検討する。

`blocks[]`の各要素（`BlockSummary`）は、次の形式である。

```ts
{ index, id: string | null, name, itemNames: string[],
  text: string,          // ブロック内のテキストの先頭200文字。連続する空白は1つにまとめる
  truncated: boolean,
  headings: [{ level, text }],
  hasImage: boolean, hasLink: boolean }
```

`id`が`null`のブロックを`target: { id }`で指定するときは、先に`block_ensure_id`を呼び出し、`id`（`bge-<n>`）を付ける。この`id`は、ブロックの位置が変わっても変わらない。`block_duplicate`で複製したブロックには`id`が付かないので、`id`で指定するときは同じように`block_ensure_id`を呼び出す。
