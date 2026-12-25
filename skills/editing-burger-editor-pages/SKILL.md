---
name: editing-burger-editor-pages
description: Edit existing BurgerEditor v4 pages through the Agent Hub — insert, replace, move, or delete blocks; update item data; adjust Front Matter; create, rename, copy, or delete pages. Use this skill whenever the workspace has a burgereditor.config.{js,mjs,ts,cjs,json} file or @burger-editor/* dependencies, and the user talks about pages, blocks, headings, Front Matter, or editing an HTML page built with BurgerEditor — even if they don't say "BurgerEditor" explicitly.
license: (MIT OR Apache-2.0)
metadata:
  author: d-zero-dev
  version: '1.0.0'
---

# BurgerEditor v4ページ編集

BurgerEditor v4のページは、Front Matterと編集可能領域（`editableArea`）からなる。編集可能領域には、`[data-bge-container]`のブロックが並ぶ。ブロックは、「アイテム」という最小単位（見出し・wysiwyg・画像など）で構成される。

このスキルは、MCPサーバー（`@burger-editor/mcp-server`）を使って操作することを前提にしている。ツールの引数の型とスキーマは、`page_blocks`や`block_insert`などのツール定義に含まれるので、ここには書かない。ここでは、ツール定義を読んでも分からない、この実装に固有の事実だけを説明する。

## 基本の手順

1. 対象のページを`page_blocks`で読み取る（「間違えやすい仕様」の1を参照）。そのページの`page_blocks`の結果が直前の会話にすでにある場合は、読み取り直さずに再利用してよい。ただし、書き込みには、直前の応答の`readToken`を使用する
2. ユーザーの指示を、ブロックの`text`・`headings`・`itemNames`と照合し、対象のブロックを1つに特定する。**特定できないときは、推測せずにユーザーに質問する**
3. `block_*`・`item_update`・`page_update`などで書き込む。書き込む前の承認は不要である。`documentRoot`はgitで管理されている前提なので、取り消しはユーザーのgit操作に任せる。`git checkout`などの破壊的操作は行わない
4. 書き込んだ後に、もう一度`page_blocks`か`page_get`で読み取り、意図どおりに変更されたことを確認してから、ユーザーに結果を報告する

## 間違えやすい仕様

次の仕様は、推測で判断しない。

1. `page_blocks`は、必ず2回に分けて呼び出す
   - 1回目は、ブロックの数（`blockCount`）や`readToken`などを返し、ブロックの一覧は返さない。ブロックが1個か2個のページでも同じである
   - 1回目の`readToken`を渡して2回目を呼び出すと、`blocks[]`が返る。`blocks[]`は各ブロックの要約で、ブロック内のテキストの先頭200文字（`text`）と、`headings`・`itemNames`などを含む
   - `data`か`html`が必要なときだけ、`block_get`を追加で呼び出す
2. `block_get`は読み取り専用のツールだが、`readToken`が必須である
3. `readToken`は、直前の応答のものを使用する。それより前の応答のものは再利用しない。`read-required`や`stale`で失敗したときは、エラーの応答に新しい`readToken`が含まれているかを確認する
   - 含まれていれば、`page_blocks`を呼び出さずに、その`readToken`で再実行できる。`currentBlocks`（先頭から最大20ブロックの`index`・`id`・`text`）も含まれる
   - 含まれていなければ、`page_blocks`で読み取り直す。ローカル開発サーバーに転送された呼び出しのエラーには、`error`と`message`だけが含まれる
4. アイテムのデータのキーは推測しない
   - `catalog_get({ name })`が返す`template`には、そのブロックのすべてのアイテムのデータのキーが含まれている。カタログの定義の`data`にあるキーにはその値が、ほかのキーには空文字列が設定されている。`template`は`block_insert`と`block_replace`の`spec`にそのまま渡せるので、値だけを書き換える
   - 個別のアイテムのキーは、`item_schema({ name })`の`dataKeys`で確認する。`dataKeys`はキャメルケースに変換済みなので、テンプレートのHTMLの`data-bge="xxx-yyy"`を`xxxYyy`に変換する必要はない
5. `block_move`の`to`は、移動した後の並びでの`index`である（`Array.prototype.splice`と同じ）。`[A,B,C,D]`で`move({index:0}, 2)`を実行すると、`[B,C,A,D]`になる。現在の`index`が2の要素の手前に移動するわけではない
6. `page_update`の`ops`には、`spec`ではなく、レンダリング済みのHTMLの文字列（`blockHtml`）を渡す
   - `block_get`の応答や`dryRun`の`diff.after`などでHTMLを取得済みの場合を除き、`block_insert`や`block_replace`を順番に呼び出すほうが簡単である
   - `page_update`は、操作が1つでも失敗すると、何も保存しない
7. `item_update`の`itemIndex`は、`[data-bge-item]`のDOM順の番号である。`[data-bgi]`のラッパーがないアイテムも1つとして数える。`page_blocks`の`itemNames`の並びと対応する
8. `style_options_list`に含まれないスタイルオプションのカテゴリは、エディタでも選択できない
   - `style_options_list`は、エディタのブロックオプションダイアログと同じ規則で検出した選択肢を返す。組み込みのカテゴリは常に含まれる
   - プロジェクト独自のカテゴリが含まれないときは、そのCSSが設定の`stylesheets`に指定されていないか、読み込めなかった可能性がある
   - カテゴリ名と値名は、必ず`style_options_list`で確認する。推測で`--bge-options-<カテゴリ>--<値名>`を書かない
9. `page_create`・`page_rename`・`page_copy`は、どの場合も既存のページを上書きしない。作成先・変更先・複製先にすでにページがあると、`exists`エラーになる。上書きするときは、先に`page_delete`で削除する
10. `.html`ファイルを`Edit`や`Write`で直接書き換えない。必ずCLIかMCPのツールを使用する
11. `dryRun: true`は、ページが実在する場合だけ使用できる。存在しないパスを指定すると`not-found`エラーになるので、まだ存在しないページの内容はプレビューできない

## エラーと対処

| エラーコード                          | 意味                                                                                                       | 対処                                                                                                                                                                                        |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `read-required`                       | `readToken`が必要なツールに、`readToken`を渡していない                                                     | 応答に`readToken`が含まれていれば、それを使って再実行する。含まれていなければ、`page_blocks`で読み取り直してから再実行する                                                                  |
| `stale`                               | `readToken`が、ページの現在の内容と一致しない（別のプロセスや、人間によるIDEでの編集で変更された場合など） | `read-required`と同じ方法で再実行する。`index`がずれた可能性があれば、`target.id`で指定する                                                                                                 |
| `exists`                              | `page_create`・`page_rename`・`page_copy`の作成先・変更先・複製先に、すでにページがある                    | 上書きするときは、先に`page_delete`で削除する。これらのツールは、設計上、上書きしない                                                                                                       |
| `user-editing`                        | ブラウザで開いているタブを、人間が操作している（ダイアログを開いているか、HTMLソースを編集している）       | `references/live-editing.md`を参照し、`editor_wait_for_event({ types: ['ui-idle'] })`で待ってから再実行する                                                                                 |
| `range`                               | `index`が範囲外か整数以外である、または`target.id`のブロックが見つからない                                 | `page_blocks`で読み取り直し、正しい`index`か`id`を確認する                                                                                                                                  |
| `not-found`                           | ページが存在しない、または存在しないツール名を指定した                                                     | `page_list`でパスの表記を確認する                                                                                                                                                           |
| `invalid`                             | 入力スキーマの違反、正規表現のエラー、`documentRoot`の外のパス、名前のないリンク画像・スライドなど         | エラーメッセージに具体的な原因が書かれているので、それに従って入力を修正する                                                                                                                |
| `no-such-area`                        | 設定の`editableArea`のセレクタに一致する要素がページにない                                                 | エラーメッセージの末尾にある候補のセレクタと、`config_resolve`の結果を照合する。設定の修正は、このスキルの範囲外である（`building-burger-editor-projects`スキルで扱う）。ユーザーに報告する |
| `local-unreachable`・`local-required` | ローカル開発サーバー（`bge`）に接続できない、またはdiskモードで、localモード専用のツールを呼び出した       | ユーザーに状況を報告するだけでよい。**自分で`bge`を起動しない**                                                                                                                             |

## `references/`を参照する条件

| 作業                                                                                        | 参照するファイル                 |
| ------------------------------------------------------------------------------------------- | -------------------------------- |
| ブラウザで開いているページを、その場で編集する。`user-editing`・`local-*`のエラーに対処する | `references/live-editing.md`     |
| 新しいブロックを作成する。`spec`の形式や、アイテムのデータ構造を確認する                    | `references/blocks-and-items.md` |
| 余白・背景色・幅・カラム数などの見た目を変更する                                            | `references/styling.md`          |
| ページを作成・複製・連結・削除するか、名前を変更する。`virtualTree`を使うプロジェクトを扱う | `references/page-operations.md`  |
| ブロックになっていない既存のHTMLを、ブロック構造に変換する                                  | `references/convert-raw-html.md` |
| MCPサーバーを使用できない環境（CIやシェルスクリプトなど）から操作する                       | `references/cli-fallback.md`     |
