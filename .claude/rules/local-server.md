---
paths:
  - 'packages/@burger-editor/local/src/app.ts'
  - 'packages/@burger-editor/local/src/routes/**'
  - 'packages/@burger-editor/local/src/agent/**'
  - 'packages/@burger-editor/local/src/commands/**'
  - 'packages/@burger-editor/local/src/create-local-server*.ts'
  - 'packages/@burger-editor/local/src/index*.ts'
  - 'packages/@burger-editor/local/src/__tests__/fixtures.ts'
---

# local のサーバー側

- ルートは `createApp()` の中で、`hostGuard` → `tokenLogin` → `requireAuth` の `.use('*')` より後に `.route()` する。独自の `Hono` アプリを別に待ち受けさせない
- 静的ファイルのフォールバック（`assetsFallback`）は最後に置く。新しいルートはそれより前に足す（後ろに置くと隠れる）
- `requireAuth` は `/api/health` と `SELF_GUARDED_PREFIXES`（`/api/agent`・`/ws`）を素通しする。この配下にルートを足すときは自分で認証する
- 状態をルートの `let` で持たない。`AppContext`（`config` / `store` / `agent`）経由で受け取る。仮想ファイルツリーの状態を持つのは `createResolverStateStore()` だけ
- 論理パスの入力は `isSafeLogicalPath` で検証する（`..` / `.` / NUL を拒否）
- `helpers/{front-matter,html-detection,no-editable-area-error,edit-content}.ts` と `model/{file-tree,virtual-path-resolver,get-user-config}.ts` は互換用の re-export。直すときは `core` / `file-io` 側を直す
- サーバー側のテストはプロジェクト `local` に置く。HTTP の振る舞い（ルート・ミドルウェア・認証・upgrade の拒否）は、`app.request()` か `hono/testing` の `testClient` で in-process に（ソケットを開かずに）検証する
- ソケットを開くテストを書いてよいのは、in-process では観察できない振る舞いを検査するときだけ。そのテストの中で、前段や対照として HTTP のリクエストや upgrade の拒否を実ソケットで送るのは構わない
  - WebSocket の upgrade を受理した後の振る舞い: `app.request()` には `serve()` が渡す env（`HttpBindings.incoming` など）が無く、受理するはずの upgrade も 500 になる。`__tests__/fixtures.ts` の `createTestServer` を使う
  - `createLocalServer` 自体の listen と停止（`port`・`url` の報告、dispose の後に接続を拒むこと）
  - `commands/` のサーバーの起動から終了まで（`bootLocalServer` / `runServerCommand`）: listen、bind の失敗、起動で組み立てた認証、起動後の手順（ブラウザを開く処理とその失敗）、シグナルでの終了
  - ビルド済みの bin を子プロセスで起動し、argv から起動までを通すこと（`index.spec.ts`）
- ソケットを開くときは、`127.0.0.1` の `port: 0`（空いているポート）で listen し、`127.0.0.1` で接続する。`'localhost'` は、一部の CI で bind と接続の名前解決が食い違い、接続が拒否される
  - 例外は、それ自体を検査するときだけ: 非ループバックの bind は `0.0.0.0` で listen して `127.0.0.1` で接続する。bind の失敗は、先に `port: 0` で listen して埋めたポートを、そのアドレスと一緒に渡す
