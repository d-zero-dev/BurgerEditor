---
paths:
  - 'packages/@burger-editor/custom-element/src/**'
---

# custom-element

- 状態（`mode`、`hasStructureChange`、TipTapの状態）は、子の`<bge-wysiwyg>`だけで管理する。親の`<bge-wysiwyg-editor>`は状態を参照するだけで、同じ状態を保持しない
- 子は状態が変わると`transaction`か`bge:structure-change`を発火し、親はそれを購読してUIを更新する。`bge:structure-change`は、モードを切り替えるたびに発火するわけではない。モードを切り替えるUIでは、切り替えた直後にボタンを直接更新する（詳細は`bge-wysiwyg-editor-element/index.ts`のファイル先頭のJSDoc）
- 初期化では、先にリスナーを登録し、その後で現在の状態を取得してUIに反映する。リスナーは後で解除できるように、`AbortController`のsignalを渡して登録する
- 書式やツールバーボタンを追加するときは、スキル`tiptap-extension`に従う
- テストのプロジェクトは`custom-element`（Chromium）である
