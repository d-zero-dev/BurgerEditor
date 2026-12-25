---
paths:
  - 'packages/@burger-editor/file-io/src/**'
  - 'packages/@burger-editor/cli/src/**'
  - 'packages/@burger-editor/mcp-server/src/**'
  - 'packages/@burger-editor/build/src/**'
---

# Node側のパッケージ（`file-io`・`cli`・`mcp-server`・`build`）

- `@burger-editor/blocks`は、メインのエントリーポイントだけをインポートする。`@burger-editor/blocks/editor`、`@burger-editor/client*`、`react`には依存させない。依存すると、Reactをインストールしていない環境では起動時にエラーになる。モノレポ内ではルートにReactがあるため、通常のテストでは再現しない。ESLintではこれらのパッケージの依存を検査していないので、`yarn verify:packed-install`と`cli`の`bin.spec.ts`でしか検出できない
- ファイルシステム、設定、パスの解釈には、`file-io`の`resolveConfig()`と`resolvePathInput()`を使う。`cli`、`mcp-server`、`build`で独自に実装しない
- AIエージェント向けツールは、`cli`の`agent-tools/tools/`に定義して`agentTools`に追加する。`mcp-server`と`local`は、それを登録するだけである
- `BlockOp`の型は`core`で定義する。`cli`の`blockOpSchema`は検証するだけである
- `cli`が標準出力に出力するのは、1行のJSONだけにする。ログと警告は標準エラー出力に出力する
- `cli`にサブコマンドを追加するときは、`src/handlers.ts`に処理を実装し、`src/bin.ts`の`commands`に登録する
- `cli`が出力するJSONの形の変更は、破壊的変更として扱う（`git`スキルの「破壊的変更と振る舞いの変更」）
- `file-io`に設定の項目を追加するときは、`src/types.ts`の`BurgerEditorConfig`を更新する。`local`でも使う項目は、`local/src/types.ts`の`LocalKeys`にも追加する
- `file-io`にファイルを読み書きする処理を追加するときは、`edit-content.spec.ts`か新しいspecファイルに、必ずテストを追加する
- `DOMParser`やjsdomを別の実装に置き換えるときは、`file-io`の`dom-shim.spec.ts`で互換性を確認する
- `loadResolverState`のエラーの種類を追加または変更するときは、`ResolverInvalidEntry.reason`のユニオン型とテストの両方を更新する
