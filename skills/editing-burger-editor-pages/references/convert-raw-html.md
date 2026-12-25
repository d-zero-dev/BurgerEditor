# ブロックになっていないHTMLの変換

ブロックになっていない既存のHTMLのページを、BurgerEditorのブロック構造に変換する。専用のツールはない。どのブロックに変換するかは、プロジェクトのカタログとスタイルによって異なる。変換の候補を考え、ユーザーと調整しながら進める。

## 手順

### 1. 変換元のページと、使用できる選択肢を確認する

```
page_get { path: "<page>" }      // HTMLと、既存のFront Matterを返す
catalog_list
style_options_list
container_options_list
```

### 2. 意味の単位に分割する

| 変換元のHTML                                        | 変換後のブロック                                                            |
| --------------------------------------------------- | --------------------------------------------------------------------------- |
| 単独の`<h2>`                                        | `h2`                                                                        |
| 単独の`<h3>`                                        | `h3`                                                                        |
| 連続する`<p>`・`<ul>`・`<ol>`                       | 1つの`wysiwyg`にまとめる                                                    |
| 単独の`<img>`                                       | `image`                                                                     |
| `<table>`                                           | `table`                                                                     |
| 見出し・テキスト・画像の組み合わせ                  | `wysiwyg`にまとめるか、`image-text`などの画像とテキストのブロックに分割する |
| `<a class="btn">`など、ボタンとして使われている要素 | `button`                                                                    |

**どのブロックに変換するかを判断できない部分は、推測せずにユーザーに質問する**。ブロック名とアイテムのデータの形式は、`blocks-and-items.md`の手順（`catalog_get`の`template`をそのまま使用する）に従う。

### 3. 変換案を提示する

```
変換案：
| 元 | 変換後 |
|---|---|
| `<h2>会社概要</h2>` | h2（titleH2 = "会社概要"） |
| `<p>弊社は…</p>` | wysiwyg |
| ...判断できない部分... | 候補AとBのどちらにするか教えてください |
```

方針が決まったら、書き込みに進んでよい。承認を待つ必要はないが、候補が複数ある部分は、手順2のとおり必ずユーザーに質問する。

### 4. バックアップを作成してから置き換える

`page_create`と`page_rename`は、作成先や変更先がすでに存在すると、上書きせずに`exists`エラーになる。このため、次の順番で実行する。

`page_copy`・`page_delete`・`page_rename`には`readToken`が必要である。変換元の`readToken`は、`page_blocks`の1回目の応答で取得する。`<page>.new.html`の`readToken`は、`page_create`の応答に含まれるものを使用する。`page_copy`の応答の`readToken`は複製先のものなので、変換元には使用しない。

1. `page_copy { from: "<page>", to: "<page>.bak.html", readToken }`で、バックアップを作成する
2. `page_create { path: "<page>.new.html", frontMatter: <変換元のFront Matter>, blocks: [...] }`で、ブロック構造のページを別のパスに作成する
3. 変換前と変換後のページの比較を、ユーザーに依頼する
4. `page_delete { path: "<page>", readToken }`で変換元を削除してから、`page_rename { from: "<page>.new.html", to: "<page>", readToken }`で名前を変更する。先に`page_rename`を実行すると`exists`エラーになるので、必ずこの順番で実行する

`.bak.html`は、`documentRoot`に残り、`page_list`にも表示される。不要になったら、ユーザーの判断で削除する（`page_delete`）。ユーザーの許可なしに削除しない。

### 5. 変換の結果を確認する

`page_blocks`で構造を、`page_get`でHTMLを確認する。意図と異なる部分があれば、そのブロックを`block_replace`で修正する。

## 禁止事項

- 変換元のファイルを直接上書きすること（必ずバックアップを作成し、別のパスに作成したページで置き換える）
- カタログにない種類のブロックを、独自のHTMLで挿入すること
- Front Matterを引き継がずに、新しいページを作成すること
