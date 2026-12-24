# `@burger-editor/legacy`

BurgerEditor v3までのブロックとアイテムのHTMLテンプレートを参照できるパッケージ。アイテムは、v3では「タイプ」という名前だった。

```ts
import { blocks, items } from '@burger-editor/legacy/v3';

// 値はHTMLの文字列
blocks; // { [blockName: string]: string }
items; // { [exTypeName: string]: string }
```
