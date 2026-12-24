# `@burger-editor/storybook`

編集UIを、実際のエンジンを起動せずに一覧・確認するためのStorybook。`@burger-editor/client`のコンポーネント、カルーセルのアイテムエディタ、Front Matterのエディタのほか、公開ページでのカルーセルの表示も確認できる。privateパッケージで、npmには公開しない。

## 使い方

リポジトリのルートから実行する。

```sh
yarn storybook        # 開発サーバー（http://localhost:6006）
yarn build-storybook  # 静的ビルド
```

## 方針

- Storybookは、見た目を確認するためだけに使う。見た目のリグレッションは、`client`のVRテスト（`vr`プロジェクト）で検出する。Storybookにはtest-runnerやChromaticを導入しない
- エンジンは、`@burger-editor/client/testing/mock-engine`の`createMockEngine()`で作る。`uiState`と`commandBus`には実際のインスタンスを使い、コンポーネントが呼び出すメソッドだけを差し替える
- モックで再現できないコンポーネントは、描画だけを行う子コンポーネントを切り出して、そのストーリーを作る。たとえば、`BlockMenu`はマウスの位置から実際のブロックを特定するので、描画部分の`BlockMenuView`のストーリーを作っている
