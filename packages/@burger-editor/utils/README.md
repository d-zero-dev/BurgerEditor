# `@burger-editor/utils`

BurgerEditorの各パッケージで共有する、汎用のユーティリティ関数。

## インストール

```sh
yarn add @burger-editor/utils
```

## 使い方

```ts
import {
	camelCase,
	kebabCase,
	markdownToHtml,
	htmlToMarkdown,
} from '@burger-editor/utils';

camelCase('my-property-name'); // => 'myPropertyName'
kebabCase('backgroundColor'); // => 'background-color'
markdownToHtml('# Title'); // => '<h1>Title</h1>\n'
```

キャメルケースとケバブケースの変換、MarkdownとHTMLの相互変換、日付の書式設定、HTMLの操作などの関数を提供する。関数の一覧とシグネチャは、パッケージに含まれる型定義（`dist/index.d.ts`）を参照。

## ライセンス

Dual Licensed under MIT OR Apache-2.0
