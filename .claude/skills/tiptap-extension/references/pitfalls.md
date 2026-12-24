# よくある問題とデバッグの方法

症状ごとに原因をまとめている。`src/`で始まるパスは、`packages/@burger-editor/custom-element/`からの相対パスである。

## 目次

- [ツールバーボタンが表示されない](#ツールバーボタンが表示されない)
- [ツールバー全体が表示されず、要素の初期化で例外が発生する](#ツールバー全体が表示されず要素の初期化で例外が発生する)
- [ボタンを押しても何も起きない](#ボタンを押しても何も起きない)
- [ボタンのdisabledとaria-pressedが更新されない](#ボタンのdisabledとaria-pressedが更新されない)
- [型エラーでビルドが失敗する](#型エラーでビルドが失敗する)
- [カスタム属性が保持されない、または不正な値が残る](#カスタム属性が保持されないまたは不正な値が残る)
- [カスタムParagraphが反映されない](#カスタムparagraphが反映されない)
- [構造の変更として検出され、HTMLモードで開く](#構造の変更として検出されhtmlモードで開く)
- [属性のスタイルが適用されない](#属性のスタイルが適用されない)
- [デバッグの方法](#デバッグの方法)

## ツールバーボタンが表示されない

- 表示するかどうかは、`src/bge-wysiwyg-editor-element/index.ts`のテンプレートにある`commands.includes('xxx')`の分岐で決まる。分岐（`renderIconToolbarButton()`の呼び出し）がないと、どのように指定しても表示されない
- `commands`属性を指定すると、その値に含まれるボタンだけが表示される。`static defaultCommands`は、`commands`属性がないときだけ使われる
- `commands`属性の値には、`trim()`と`toLowerCase()`が適用される。ボタン名は、小文字のケバブケースにする

## ツールバー全体が表示されず、要素の初期化で例外が発生する

- `TOOLBAR_BUTTON_ACCESSIBLE_NAMES`にボタン名がないと、`renderIconToolbarButton()`が`Missing accessible name for toolbar button: <name>`をスローする

## ボタンを押しても何も起きない

- `bindToggle()`の`switch`に、該当するボタン名の`case`がない。`default`もないので、エラーは出力されない
- `renderIconToolbarButton()`に`toggleCommand`を渡していない。`command="--wysiwyg-toggle"`と`commandfor`が付かないので、起動しない（`click`のイベントハンドラは使わない規約なので、Invoker Commandsで起動する）

## ボタンのdisabledとaria-pressedが更新されない

- `BUTTON_TO_STATE_KEY_MAP`に、ケバブケースのボタン名とキャメルケースのstateキーの対応がない。`updateButtonState()`は、開発ビルドで`console.warn('Unknown button type: <name>')`を出力し、状態を更新しない
- `getCurrentEditorState`（`src/utils/get-current-editor-state.ts`）にstateキーがないか、`disabled`を判定する`editor.can()...`が誤っている
- `link`や`buttonLikeLink`のように常に有効にするときは、`disabled: false`を返す

## 型エラーでビルドが失敗する

- `EditorState`は`Record<EditorNode, NodeState>`なので、`EditorNode`に追加したキーを`getCurrentEditorState`が返さないと、型エラーになる（逆の場合も同じ）
- `BUTTON_TO_STATE_KEY_MAP`の値の型は`keyof EditorState`なので、`EditorNode`にないキーは書けない
- カスタム拡張のコマンドを`declare module '@tiptap/core'`で宣言しないと、`editor.chain().xxx()`が型エラーになる
- Vitestは型を検査しないので、テストが成功しても、必ず`yarn build`で確認する

## カスタム属性が保持されない、または不正な値が残る

- `parseHTML`か`renderHTML`のどちらかがない
- 値が`null`のときに、`renderHTML`が`{}`を返していない
- `parseHTML`で値を検証せず、そのまま返している（許可する値のリストで検証する）

書き方は、[custom-extension.md](custom-extension.md#属性のparsehtmlとrenderhtml)を参照する。

## カスタムParagraphが反映されない

- `StarterKit`の`paragraph`と同じ名前の拡張は両方とも登録され、ソートした後に後ろにある拡張がスキーマに採用される。`BgeWysiwygEditorKit`の`addExtensions()`に追加すると、後ろになる
- `priority`を親（1000）より大きくすると前に並び、`StarterKit`の拡張が採用される
- コンソールの`[tiptap warn]: Duplicate extension names found: ['paragraph']`は、同じ名前で上書きしているために出力される、想定している警告である

詳細は、[custom-extension.md](custom-extension.md#既存のノードを同じ名前の拡張で上書きする)を参照する。

## 構造の変更として検出され、HTMLモードで開く

スキーマで表現できない要素や属性を、TipTapが除去して再構築している。次の点を確認する。

- 拡張が`BgeWysiwygEditorKit`に登録されているか
- `parseHTML`のセレクタが、対象の要素に一致しているか
- 属性の`parseHTML`と`renderHTML`が、HTMLモードとデザインモードを切り替えても同じ値を返すか

`expectHTML()`の出力と元のHTMLを比較し、`hasStructureChange`が`false`になることを確認するテストを書く。

## 属性のスタイルが適用されない

`packages/@burger-editor/blocks/src/general.css`（またはアイテムの`style.css`）にスタイルがない。書き方は、[custom-extension.md](custom-extension.md#見た目に影響する属性のcss)を参照する。

## デバッグの方法

`transaction`イベントと`bge:structure-change`イベントを監視する方法と、モードを確認する方法は、`packages/@burger-editor/custom-element/docs/CUSTOMIZATION.md`の「デバッグのヒント」を参照する。`transaction`の`event.detail.state`は、ツールバー用の`Record<EditorNode, NodeState>`（`getCurrentEditorState`の結果）であり、ProseMirrorの`EditorState`ではない。

TipTapの内部の状態とHTMLの出力は、`BgeWysiwygElement.editor`で確認する。

```ts
const element = document.querySelector('bge-wysiwyg') as BgeWysiwygElement;
console.log('Stored marks:', element.editor.state.storedMarks);
console.log('Current node:', element.editor.state.selection.$from.parent);
console.log('Output HTML:', element.editor.getHTML());
```
