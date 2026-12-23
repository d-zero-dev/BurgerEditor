# MCPを使用できない環境での操作

`@burger-editor/cli`（`npx @burger-editor/cli <subcommand>`）は、MCPサーバーとほぼ同じ操作を実行できるが、引数や応答の仕様が異なる。CI、シェルスクリプト、MCPを組み込めないクライアントから操作するときだけ使用する。MCPを使用できる環境では、MCPを優先する。このスキルの`SKILL.md`とほかの`references/`は、MCPを前提に書いている。

## MCPとの仕様の違い

| 項目                                        | MCP                                               | CLI                                                                 |
| ------------------------------------------- | ------------------------------------------------- | ------------------------------------------------------------------- |
| `readToken`                                 | 既存のページを変更するツールと`block_get`に必須   | 不要（検査せずに処理を直接実行する）                                |
| ブロックの指定                              | `target: { index }`か`target: { id }`             | `index`だけ。`id`では指定できない                                   |
| `page_update`（複数の操作の一括適用）       | 使用できる                                        | 使用できない。`block-*`サブコマンドを順番に実行する                 |
| `editor_state_get`・`editor_wait_for_event` | 使用できる（Agent Hubと連携する）                 | 使用できない                                                        |
| `page_blocks`                               | `readToken`を渡して、2回に分けて呼び出す          | `page-blocks`を1回実行すると、一覧を返す（内部で2回呼び出している） |
| `dryRun`（CLIでは`--dry-run`）の戻り値      | `diff: { before, after }`（対象のブロックのHTML） | `previewContent`（編集可能領域全体のHTML）                          |

## 使い方

```bash
npx @burger-editor/cli page-blocks <path>
npx @burger-editor/cli block-insert <path> <atIndex> --spec '{"catalog":"h2","items":[[{"name":"title-h2","data":{"titleH2":"…"}}]]}'
npx @burger-editor/cli block-replace <path> <index> --spec-file ./spec.json
npx @burger-editor/cli block-delete <path> <index> --dry-run
```

- `--spec`にはJSONの文字列を、`--spec-file`にはファイルのパスを指定する。どちらの場合も、アイテムのデータのキーはキャメルケースで書く。`style`のキーには、`style-options-list`が返すカテゴリ名をそのまま書く
- 標準出力に出力するのは、常に1行のJSONである。エラーのときは、標準エラー出力に1行のJSONを出力し、終了コード1で終了する

次のサブコマンドは、MCPの同じ名前のツールとほぼ同じ引数で使用できる（`target.id`を除く）。

- ページ：`page-list`・`page-get`・`page-create`・`page-delete`・`page-rename`・`page-copy`・`page-concat`
- Front Matter：`front-matter-get`・`front-matter-set`
- ブロックとアイテム：`block-get`・`block-move`・`block-duplicate`・`block-ensure-id`・`item-update`
- カタログ・スタイル・設定：`catalog-list`・`catalog-get`・`item-list`・`item-schema`・`style-options-list`・`container-options-list`・`config-resolve`

ほかの`references/`の内容（`blocks-and-items.md`の`spec`の形式、`styling.md`のスタイルの指定方法、`page-operations.md`のページ操作の順序）は、CLIにも当てはまる。`live-editing.md`（Agent Hub）だけは、MCPのlocalモード専用なので、CLIには当てはまらない。
