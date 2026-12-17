# fixtures

baserCMS のリリースから写した、BurgerEditor 管理画面の素材です。**手で編集しません。**`yarn workspace @burger-editor/storybook import-fixtures <baserCMS リポジトリ> [<ref>]`が、このディレクトリの`README.md`以外を消して書き出し直します。

由来（リポジトリ・タグ・コミット）は`SOURCE.json`にあります。

## 内容

| パス                                 | 元（baserCMS のプラグイン内）                                                                                 |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| `blocks/`、`panel/`、`category.json` | `BurgerEditor`の`Addon/block/`、`Addon/panel/`                                                                |
| `types/`、`types.json`               | `Addon/type/`（`input.html`は`input.php`、`init.js`は`init.php`の中身）                                       |
| `display.html`                       | 管理画面の要素追加パネルなどの外枠（`BurgerEditorHelper`の出力位置が印になる）                                |
| `setting.json`、`block-options.json` | `Bge`の設定（`setting.php`）                                                                                  |
| `public/css/admin/`                  | `bc_burger_editor.css`                                                                                        |
| `public/admin-theme/`                | 管理画面テーマ（`bc-admin-third`）の CSS（bootstrap・jQuery UI・`admin/style.css`）と、参照する画像・フォント |
| `public/files/`、`public/img/`       | サンプルの画像・ファイルと、管理画面の画像                                                                    |
| `*.stories.ts`                       | `category.json`から作ったブロックごとの story                                                                 |

PHP のテンプレートは、取り込むときに解釈できる形だけを展開します。解釈できない記述があれば、取り込みが失敗します。

## ライセンス

ブロックとタイプのテンプレートは BurgerEditor 自身（D-ZERO、MIT OR Apache-2.0）のもので、baserCMS のプラグインとして配られたものを写しています。管理画面テーマの CSS は baserCMS（MIT License、Copyright (c) 2010-present, NPO baser foundation）のもので、規則を削らずに写しています（インラインのソースマップだけ捨てています）。テーマには normalize.css、Font Awesome Free、jQuery UI のテーマが含まれ、リセットの bootstrap 4.1.3（MIT）も写しています。それぞれの著作権表示とライセンスは、リポジトリ直下の`NOTICE`にあります。
