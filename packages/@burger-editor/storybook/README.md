# @burger-editor/storybook

BurgerEditor 3.x の管理画面を再現する Storybook です。公開しないパッケージで、管理画面の見た目と動きを、baserCMS を動かさずに確かめるために使います。

- **管理画面/編集領域**: iframe の編集領域全体（空、複数のブロック、下書きあり、下書きなし）。ブロックにマウスを載せるとメニュー、タイプをクリックすると編集ダイアログ、メニューの追加ボタンで要素追加パネル、設定ボタンでブロック設定が開きます
- **ブロック/**: 要素追加パネルのカテゴリごとに、ブロック 1 つだけを入れた編集領域（baserCMS から写した全ブロック）

```bash
yarn build                                  # ルートで先に実行する（client・css・frozen-patty の成果物が要る）
yarn workspace @burger-editor/storybook dev # http://localhost:6006（ルートの `yarn dev` でも起動する）
yarn workspace @burger-editor/storybook build
```

`@burger-editor/client`・`@burger-editor/css`は、コードからは読みません（client は alias でソースを読みます）。`devDependencies`に置いているのは、`lerna run build`のビルド順（この 2 つが先）を決めるためです。

## しくみ

- `@burger-editor/client`のソースをそのまま読み込み、`BgE.init()`を呼びます（`src/mount-admin.ts`）。ソースの場所を指す alias `@bge/admin`は、`.storybook/main.ts`・ルートの`vitest.config.ts`（storybook プロジェクト）・この package の`tsconfig.json`の 3 か所にあります。client のパスが変わったら、3 か所を揃えます。`BgE.init()`が読む DOM は、baserCMS のプラグイン（PHP）が出力するので、`src/fixtures/`（baserCMS のリリースから写した素材。[README](./src/fixtures/README.md)）から同じ形に組み立てます
- Storybook は、BgE を埋め込むホストとして振る舞います。`.storybook/preview.ts`が`BgE.registerHooks()`で偽の CSRF トークンを渡し、`mountAdmin`が`BgE.init()`を呼びます。ホストが行うことは、client の[README](../client/README.md)の「ホストへの組み込み」にあります
- 画像・ファイルの一覧、アップロード、削除は、メモリ上の偽のバックエンドが答えます（`src/support/fake-backend.ts`）。アップロードした画像は、そのページを開いている間だけ残ります
- 編集タイプの処理は`src/support/type-addons.ts`で登録します。CKEditor 4 と Google Maps は API の形だけを持つ代役です。CKEditor は textarea で HTML を直接編集し、地図は描きません
- Storybook はページを読み込み直さずに story を切り替えます。`mountAdmin`が前の story の DOM・ダイアログ・保存途中の内容を片付けてから、`BgE.init()`を呼び直します
- `bge_style*.css`・`burger_editor.css`とそのフォントは、client と css のビルド成果物を`.storybook/static-files.ts`（Vite のプラグイン）が配ります。`ContentArea`がファイル名で`<link>`を探すので、ハッシュ付きのファイル名にはできません

### 再現しないもの

baserCMS の編集画面（`BurgerEditorHelper::editor()`）のうち、次は再現しません。

- 各タイプの`load.php`（Google Maps の JS の読み込み。代役で置き換えています）
- `bgeconfig.json`（`ckeditorConfig`・`flag`・ブロック設定のマージ）
- `utility.cssList`（空の配列）
- 下書きのボタンを隠すモード（`editorUseDraft`が空のとき）
- iframe の`document.open()`の実ブラウザでの動き（テストは jsdom の代用で、ブラウザでの確認は手作業です）
- 管理画面のヘッダーとサイドバー（編集領域を包む`#Page`・`#Wrap`・`main.bca-main`などの構造は再現しています）
- `layout/default.php`が読む CSS のうち、日付・時刻選択やコンテキストメニューの旧ベンダー CSS と、`admin/ckeditor/editor.css`
- baserCMS の管理画面の JS（`common.bundle`など）が付ける class や style

## 素材の更新

baserCMS の版を上げるときは、素材を写し直します。リポジトリは<https://github.com/baserproject/basercms>で、BurgerEditor は`plugins/bc-burger-editor`、管理画面テーマは`plugins/bc-admin-third`です。

```bash
yarn workspace @burger-editor/storybook import-fixtures <baserCMS リポジトリのパス> [<ref>]
```

`ref`は git のタグ・ブランチ・コミットで、既定は`5.4.3`です（`scripts/import.mjs`の`DEFAULT_REF`）。指定した ref のコミットから読み、作業ツリーは読みません。コミットは`src/fixtures/SOURCE.json`に記録され、client に渡す baserCMS の版（`cmsVersion`）もここから取ります。`semver`として読めない ref（ブランチ名など）を写すと、story を開いたときに client が「baserCMS のバージョン情報が不正です」と止まります。

更新の手順:

1. `import-fixtures`を実行する（解釈できない PHP があれば、ここで失敗する）
2. `yarn test --project storybook`を実行する（素材の整合と、全タイプのダイアログが開くことを確かめる）
3. `dev`で Storybook を開き、いくつかの story を目で確かめる
4. PR に`SOURCE.json`の差分（元の版と新しい版）を書く

baserCMS の版が上がったときや、BurgerEditor のプラグインに変更が入ったとき（`init.php`が触る API が増えたとき）が、更新の機会です。偽のバックエンド（`src/support/fake-backend.ts`）は、プラグインの`BurgerEditorController`（`img_list`・`img_upload`・`img_delete`・`file_*`）と`getFileListWithPagination`（1 ページ 10 件・ID の降順・先頭に「画像無し」）に合わせてあります。

## 注意

- この Storybook は公開していません。どこかに配る場合は、ドメインの直下（`/`）にします。偽のバックエンドの URL やサンプル画像の URL が`/`からの絶対パスなので、サブパスに置くと画像が読めません
- story は、下書きありを既定にしています（baserCMS 標準の固定ページ・ブログ記事の編集画面が下書きを持つため）。下書きのない編集画面は`下書きなし`の story で確かめます
- lerna の`version`は、この package の`version`と、`@burger-editor/client`・`@burger-editor/css`への依存の版も書き換えます（リリースのときに、この package の差分が出ます）
