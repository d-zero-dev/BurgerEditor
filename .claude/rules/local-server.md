---
paths:
  - 'packages/@burger-editor/local/src/app.ts'
  - 'packages/@burger-editor/local/src/routes/**'
  - 'packages/@burger-editor/local/src/agent/**'
  - 'packages/@burger-editor/local/src/commands/**'
  - 'packages/@burger-editor/local/src/helpers/{front-matter,html-detection,no-editable-area-error,edit-content}.ts'
  - 'packages/@burger-editor/local/src/model/{file-tree,virtual-path-resolver,get-user-config}.ts'
  - 'packages/@burger-editor/local/src/create-local-server*.ts'
  - 'packages/@burger-editor/local/src/index*.ts'
  - 'packages/@burger-editor/local/src/__tests__/fixtures.ts'
---

# localのサーバー側

- ルートは`createApp()`の中で、`hostGuard`、`tokenLogin`、`requireAuth`の`.use('*')`より後に`.route()`で登録する。別の`Hono`アプリを作成して待ち受けさせない
- 静的ファイルのフォールバック（`assetsFallback`）は最後に登録する。新しいルートはそれより前に追加する（後に追加すると、先にフォールバックに一致し、追加したルートは実行されない）
- `requireAuth`は、`/api/health`と`SELF_GUARDED_PREFIXES`（`/api/agent`と`/ws`）を認証の対象から除外する。この配下にルートを追加するときは、そのルートに認証を実装する
- 状態をルートの`let`で保持しない。`AppContext`（`config`、`store`、`agent`）から受け取る。仮想ファイルツリーの状態は、`createResolverStateStore()`だけで管理する
- 論理パスの入力は`isSafeLogicalPath`で検証する（`..`、`.`、NULを拒否する）
- `helpers/{front-matter,html-detection,no-editable-area-error,edit-content}.ts`と`model/{file-tree,virtual-path-resolver}.ts`は、互換性のための再エクスポートである。修正するときは、`core`か`file-io`の実装を修正する
- `model/get-user-config.ts`は、`file-io`の`resolveConfig()`を呼び出し、`host`の検査と`configDir`の追加だけを行う。設定の解決を修正するときは、`resolveConfig()`を修正する
- サーバー側のテストはプロジェクト`local`に置く。HTTPの振る舞い（ルート、ミドルウェア、認証、アップグレードの拒否）は、`app.request()`か`hono/testing`の`testClient`を使い、ソケットを開かずに同じプロセス内で検証する
- ソケットを開くテストは、同じプロセス内では観察できない振る舞いを検証するときだけ書く。そのテストの中で、事前の準備や比較のために、HTTPリクエストや、拒否されるアップグレードを、実際のソケットで送信してもよい
  - WebSocketへのアップグレードを受理した後の振る舞い：`app.request()`には`serve()`が渡すenv（`HttpBindings.incoming`など）がないので、受理するはずのアップグレードも500になる。`__tests__/fixtures.ts`の`createTestServer`を使う
  - `createLocalServer`自体の待ち受けと停止（`port`と`url`の報告、disposeの後に接続を拒否すること）
  - `commands/`のサーバーの起動から終了まで（`bootLocalServer`、`runServerCommand`）：待ち受け、バインドの失敗、起動時に構成する認証、起動後の手順（ブラウザを開く処理とその失敗）、シグナルによる終了
  - ビルド済みのbinを子プロセスで起動し、引数の解析から起動までを実行できること（`index.spec.ts`）
- ソケットを開くときは、`127.0.0.1`の`port: 0`（空いているポート）で待ち受け、`127.0.0.1`に接続する。`'localhost'`を使うと、一部のCIではバインドと接続で名前解決の結果が異なり、接続が拒否される
  - 例外は、次の2つを検証するときだけである。ループバックアドレス以外へのバインドは、`0.0.0.0`で待ち受けて`127.0.0.1`に接続する。バインドの失敗は、先に`port: 0`で待ち受けて使用中にしたポートを、そのアドレスと一緒に渡して再現する
