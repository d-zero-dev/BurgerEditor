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
