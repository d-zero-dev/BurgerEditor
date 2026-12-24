# ページ単位の操作

## 作成・名前の変更・複製・連結・削除

| ツール        | 動作                                                                                                                                                                       |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `page_create` | 新しいページを作成する。同じパスのページがすでに存在すると、上書きせずに`exists`エラーになる。新しいページのテンプレートは、`config_resolve`の`newFileContent`で確認できる |
| `page_rename` | ページの名前を変更する                                                                                                                                                     |
| `page_copy`   | ページを複製する                                                                                                                                                           |
| `page_concat` | `sources`の編集可能領域の内容を、`to`に順番に連結する。`sources`は1つ以上必要である。`to`が存在しない場合は、新しく作成する                                                |
| `page_delete` | ページを削除する。破壊的操作なので、対象があいまいなまま実行しない                                                                                                         |

`page_rename`と`page_copy`は、変更先・複製先（`to`）がすでに存在すると、常に`exists`エラーになる。上書きするときは、先に`page_delete`で削除する。

上の表のうち、`page_create`以外のツールには、操作するページの`readToken`が必要である。直前の`page_blocks`の応答か、書き込みに成功したときの応答に含まれるものを使用する。`page_concat`では、`sources`のすべてのページと、すでに存在する`to`の`readToken`を渡す。

## パスの扱い

- 先頭の`/`は、OSのルートではなく`documentRoot`の直下を表す
- `/`で終わるパスには、`indexFileName`のファイル名が自動的に補完される。デフォルトは`index.html`で、プロジェクトの設定で変更できる
- `virtualTree.enabled: true`のプロジェクトでは、Front Matterの`path`（または`virtualTree.pathKey`に指定したキー）の値が論理パスになる。CLIとMCPのツールは、論理パスと実際のファイルのパスのどちらも受け付ける

## `invalidPages`（`virtualTree`が有効なときだけ）

`virtualTree.enabled: true`のプロジェクトに、論理パスを取得できないファイル（移行前の古いページなど）があっても、`page_list`は停止しない。そのファイルを論理パスの登録から除外し、戻り値の`invalidPages: [{ file, reason, message }]`に含める。`tree`はディスク上のファイルの一覧なので、そのファイルも含まれる。移行が必要なページを特定するために使用する。

| `reason`                  | 意味                                              |
| ------------------------- | ------------------------------------------------- |
| `missing-key`             | Front Matterに`pathKey`で指定したキーがない       |
| `invalid-type`            | 値が文字列ではない                                |
| `empty-path`              | 値が空である（`/`だけの値を含む）                 |
| `javascript-front-matter` | Front MatterがJavaScript（`---js`）で書かれている |

## Front Matter

- `front_matter_get`で読み取り、`front_matter_set`で書き込む。`front_matter_set`には`readToken`が必須である
- `front_matter_set`は、デフォルトではマージする。既存のキーを残したまま、一部だけを更新できる。`replace: true`を指定すると、全体を置き換える
- `patch`に配列を渡すと失敗する。配列を書き込むときは、オブジェクトのキーの値として渡す
- 複数のページに同じ変更を適用するときは、`page_list`でパスの一覧を取得し、ページごとに`page_blocks`で`readToken`を取得してから`front_matter_set`を呼び出す。`readToken`はページごとに異なるので、ほかのページのものを使用しない。`front_matter_get`の応答には`readToken`が含まれない
