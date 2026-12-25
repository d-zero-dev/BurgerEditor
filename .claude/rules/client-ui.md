---
paths:
  - 'packages/@burger-editor/client/src/**'
  - 'packages/@burger-editor/blocks/src/items/*/editor.tsx'
---

# 編集UI（React）

- `engine`をpropsで渡さない。`useEngine()`で取得する（`engine`を受け取るのは`EngineProvider`だけ）
- ボタンの動作は`command`と`commandfor`で宣言する（`click`はESLintで禁止している）。エンジンを操作するコマンドは`BGE_COMMAND`と`registerEngineCommands()`で定義し、表示だけを変更するコマンドは`useCommand()`で受け取る。`CommandEvent`はバブリングしないので、`useCommand()`のrefは、`commandfor`で指定した要素そのものに設定する
- 1つのdocumentに複数のエンジンが存在することがある。固定のIDは使わず、`useId()`か`engine.commandBus.receiverId`を使う
- 見た目を変更したら`yarn test:vr:docker`を実行する。意図した変更なら`yarn test:vr:docker:update`でベースラインを更新する（VRの結果がCIと一致するのは、Dockerで実行したときだけ）
- テストのプロジェクトは`client`（Chromium）である。React Compilerなしの動作は`BGE_NO_COMPILER=1 yarn test:no-compiler`で確認する
