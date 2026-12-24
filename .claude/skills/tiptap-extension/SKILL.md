---
name: tiptap-extension
description: '@burger-editor/custom-elementの<bge-wysiwyg>と<bge-wysiwyg-editor>に、TipTap拡張（Mark、Node、属性）とツールバーボタンを追加する手順。型定義、ツールバーの状態、ボタンの処理、テスト、ドキュメントの変更箇所と、検証の手順をまとめている'
when_to_use: '@burger-editor/custom-elementのWYSIWYGエディタに、新しい書式（Mark）、ブロック（Node）、既存のノードの属性を追加するとき。組み込みのツールバーボタンを追加または変更するとき。src/tiptap-extentions/か、src/bge-wysiwyg-editor-element/index.tsのツールバーを変更するとき'
---

# TipTap拡張の追加（@burger-editor/custom-element）

パッケージ本体に組み込みの拡張とボタンを追加する、コントリビューター向けの手順である。利用者がサブクラスで独自のボタンを追加する方法は、`packages/@burger-editor/custom-element/docs/CUSTOMIZATION.md`を参照する。

パスは、リポジトリのルートからの相対パスで書いている。

## 重要な規則

- ボタンを追加するときは、次の**7か所をすべて変更する**。1つでも漏れると、ボタンが表示されない、動作しない、状態が更新されない、要素の初期化に失敗する、のいずれかが発生する（症状と原因は[references/pitfalls.md](references/pitfalls.md)）
  - `EditorNode`型
  - `BgeWysiwygElement`の操作メソッド
  - `getCurrentEditorState`
  - `BUTTON_TO_STATE_KEY_MAP`
  - `TOOLBAR_BUTTON_ACCESSIBLE_NAMES`
  - テンプレートのボタン
  - `bindToggle()`の`case`
- 公式の拡張を優先する。独自の属性や動作が必要なときだけ、カスタム拡張を実装する
- `custom-element`は公開するパッケージなので、`dependencies`は`^`の範囲で指定する。固定したバージョンで追加すると、`scripts/published-ranges.spec.mjs`が失敗する（ルート`CLAUDE.md`の「依存関係の追加」）
- Vitestは型を検査しない。型の整合性は`yarn build`で確認する

## MarkとNodeの使い分け

| 種類 | 対象                                     | 例                                                        |
| ---- | ---------------------------------------- | --------------------------------------------------------- |
| Mark | インラインの装飾。同時に複数を適用できる | bold、italic、subscript、superscript、link                |
| Node | ブロックの構造。属性と階層がある         | paragraph、heading、blockquote、bulletList、note、flexBox |

既存のノードに属性を追加するだけなら、そのノードを`extend()`するカスタム拡張にする（例：`ParagraphWithAlign`）。

## 手順

### 1. 依存パッケージを追加する（公式の拡張を使う場合）

```sh
yarn workspace @burger-editor/custom-element add @tiptap/extension-xxx@^<ほかの@tiptap/*と同じバージョン>
```

- 既存の`@tiptap/*`のバージョンを`packages/@burger-editor/custom-element/package.json`で確認し、同じ範囲を指定する
- `@tiptap/*`は、Renovateの`group:monorepos`で自動的にグループ化されるので、`.github/renovate.json`への追加は必要ない。`@tiptap/*`以外のパッケージを追加するときは、ルート`CLAUDE.md`の「依存関係の追加」に従って、グループ化が必要かどうかを判断する

### 2. 拡張を登録する

- 公式の拡張：`packages/@burger-editor/custom-element/src/tiptap-extentions/index.ts`でインポートし、`BgeWysiwygEditorKit`の`addExtensions()`が返す配列に追加する

  ```ts
  import { Extension } from '@tiptap/core';
  import Subscript from '@tiptap/extension-subscript';

  export const BgeWysiwygEditorKit = Extension.create({
  	name: 'bge-wysiwyg-editor-kit',
  	addExtensions() {
  		return [Subscript /* ... */];
  	},
  });
  ```

- カスタム拡張：`packages/@burger-editor/custom-element/src/tiptap-extentions/<name>.ts`を作成し、`declare module '@tiptap/core'`でコマンドの型を宣言してから、同じように登録する。書き方は[references/custom-extension.md](references/custom-extension.md)を参照する

### 3. 型とメソッドを追加する

- `packages/@burger-editor/custom-element/src/bge-wysiwyg-element/types.ts`の`EditorNode`に、キャメルケースのstateキーを追加する
- `packages/@burger-editor/custom-element/src/bge-wysiwyg-element/index.ts`の`BgeWysiwygElement`に、操作メソッドを追加する

  ```ts
  toggleSubscript() {
  	this.editor.chain().focus().toggleSubscript().run();
  }
  ```

### 4. ツールバーの状態を追加する

- `packages/@burger-editor/custom-element/src/utils/get-current-editor-state.ts`の`getCurrentEditorState`の戻り値に、キーを追加する

  ```ts
  subscript: {
  	disabled: !editor.can().chain().focus().toggleSubscript().run(),
  	active: editor.isActive('subscript'),
  },
  ```

- 同じ関数のJSDocにある「全Nボタン(M state keys)」の数を更新する

### 5. ツールバーボタンを追加する（任意）

すべて`packages/@burger-editor/custom-element/src/bge-wysiwyg-editor-element/index.ts`で変更する。

- [ ] `@tabler/icons/outline/<icon>.svg?raw`からアイコンをインポートする
- [ ] `BUTTON_TO_STATE_KEY_MAP`に`'<ケバブケースのボタン名>': '<キャメルケースのstateキー>'`を追加する
- [ ] `TOOLBAR_BUTTON_ACCESSIBLE_NAMES`に`'<ケバブケースのボタン名>': '<操作名>'`を追加する（追加しないと、`renderIconToolbarButton()`が例外をスローする）
- [ ] テンプレートに、`renderIconToolbarButton()`でボタンを追加する。起動にはInvoker Commandsを使い、宣言済みの変数`toggleCommand`を渡す（`this.id`は、指定がなければ自動で生成される）

  ```ts
  ${commands.includes('subscript') ? renderIconToolbarButton(this.id, toggleCommand, 'subscript', IconSubscript) : ''}
  ```

- [ ] 押された状態がないボタン（押すたびに1回だけ処理を実行するボタン）は、`NON_TOGGLE_BUTTONS`にも追加する（追加しないと`aria-pressed`が付き、スクリーンリーダーでトグルボタンとして読み上げられる）
- [ ] `bindToggle()`の`switch`に`case '<ボタン名>'`を追加し、手順3のメソッドを呼び出す
- [ ] デフォルトで表示する場合だけ、`static defaultCommands`に追加する

`updateButtonState()`は、`BUTTON_TO_STATE_KEY_MAP`を参照して状態を反映するので、変更する必要はない。

### 6. テストを追加する

- `packages/@burger-editor/custom-element/src/bge-wysiwyg-element/index.spec.ts`に、次のテストを追加する
  - `expectHTML`で要素と属性が保持される
  - 不正な属性値が除去される
  - HTMLモードとデザインモードを切り替えられる（構造の変更として検出されない）
- ボタンを追加したときは、`packages/@burger-editor/custom-element/src/bge-wysiwyg-editor-element/index.button-state.spec.ts`に、ボタンの有無、状態、ケバブケースからキャメルケースへの対応のテストを追加する。ボタンの総数を検証しているテスト名とアサーションも更新する
- `static defaultCommands`に追加したときは、`packages/@burger-editor/custom-element/src/bge-wysiwyg-editor-element/index.toolbar-accessible-name.spec.ts`の`EXPECTED_TOOLBAR_BUTTON_NAMES`にも操作名を追加する（デフォルトのボタンをすべて照合している）

テストの例は、[references/custom-extension.md](references/custom-extension.md#テストの例)を参照する。

### 7. CSSとドキュメントを更新する

- 見た目に影響する属性のスタイルは、`packages/@burger-editor/blocks/src/general.css`に追加する。特定のアイテムだけで使う属性なら、そのアイテムの`style.css`に追加する。`@burger-editor/css`は、ビルド時に`blocks`のCSSを統合するので、変更する必要はない
- `packages/@burger-editor/custom-element/docs/API.md`の`commands`属性の「使用可能なコマンド」に、ボタン名を追加する
- `packages/@burger-editor/storybook/src/stories/wysiwyg-field.stories.tsx`に、追加したボタンや書式を表示するストーリーがなければ追加する

## 検証

リポジトリのルートで、次のコマンドを1つずつ実行する。失敗したら、修正して再実行する。

1. `yarn build`。git worktreeでは、`NX_WORKSPACE_ROOT_PATH=<worktreeの絶対パス> yarn build`とする（指定しないと、成果物がメインのチェックアウトに書き込まれる）
2. `yarn lint`。必ずビルドの後に実行する。ビルド前に実行すると、型を使うESLintのルールが誤判定し、`--fix`が無関係なファイルを書き換える。CIがlintの後に作業ツリーの差分を検査するので、ビルド後に書き換えられたファイルはコミットに含める
3. `yarn test --project custom-element`
4. ツールバーの見た目が変わるときは、`yarn test:vr:docker`。意図した変更なら、`yarn test:vr:docker:update`でベースラインを更新する

動作しないときは、[references/pitfalls.md](references/pitfalls.md)を参照する。

## 参考にする実装

subscriptとsuperscript（公式の拡張）、段落の配置（カスタム拡張）は、すべての手順を実施した例である。

- `packages/@burger-editor/custom-element/src/tiptap-extentions/paragraph-with-align.ts`：`ParagraphWithAlign`
- `packages/@burger-editor/custom-element/src/tiptap-extentions/index.ts`：`BgeWysiwygEditorKit`
- `packages/@burger-editor/custom-element/src/bge-wysiwyg-element/types.ts`：`EditorNode`
- `packages/@burger-editor/custom-element/src/bge-wysiwyg-element/index.ts`：`toggleSubscript()`、`toggleAlign()`
- `packages/@burger-editor/custom-element/src/utils/get-current-editor-state.ts`：`getCurrentEditorState`
- `packages/@burger-editor/custom-element/src/bge-wysiwyg-editor-element/index.ts`：`BUTTON_TO_STATE_KEY_MAP`、`TOOLBAR_BUTTON_ACCESSIBLE_NAMES`、テンプレート、`bindToggle()`、`defaultCommands`
- テスト：`packages/@burger-editor/custom-element/src/bge-wysiwyg-element/index.spec.ts`、`packages/@burger-editor/custom-element/src/bge-wysiwyg-editor-element/index.button-state.spec.ts`
