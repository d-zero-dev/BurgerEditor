---
paths:
  - 'packages/@burger-editor/blocks/src/**'
---

# blocksの標準アイテム

- アイテムは3つのファイルに分ける
  - `definition.ts`：テンプレート、スタイル、`toEditorState`、`toItemData`。Reactに依存させない
  - `editor.tsx`：名前付きの関数`XxxEditor`
  - `index.tsx`：`createItem({ ...xxxDefinition, Editor: XxxEditor })`
- アイテムを追加したら、`items/items.ts`（`definition`をインポートする）と`items/editor-items.ts`（`index`をインポートする）の両方に登録する
- メインのエントリーポイント側のコード（`index.ts`、`items/items.ts`、`items/*/definition.ts`、`catalogs/**`）は、Node.jsでも読み込まれる。`react`、`react-dom`、`@burger-editor/client*`、`editor-items.js`、`*/index.js`をインポートしない（ESLintが検出する。ビルド後は`yarn verify:blocks-boundary`で検査する）
- `createItem()`の戻り値をスプレッド構文で展開しない（テスト用のゲッター`_`が例外をスローする）。定義を組み合わせるときは、`createItem()`に渡す前の`xxxDefinition`を使う
- `Editor`をメソッドの短縮記法（`{ Editor() {} }`）で書かない。`eslint-disable-next-line react-hooks/exhaustive-deps`も書かない（どちらの場合も、React Compilerが警告なしに対象から除外する）。代わりに`useEffectEvent`か、`client`の`useMountEffect()`を使う
- アイテムごとに期待するコンパイル状態は、`yarn verify:react-compiler`で検査する。意図的に対象外にしたアイテムは、`scripts/check-react-compiler-coverage.mjs`の`EXPECTED_UNCOMPILED`に記載している
- `Editor`のpropsは`{ state, setState, item }`だけである。`engine`や`config`は`useEngine()`で取得する
- 公開する型は、手書きの`types.d.ts`（メインのエントリーポイント）と`editor.d.ts`（`./editor`）にある。公開する型を変更したら、この2つも修正する
- テストの`*.spec.ts`はプロジェクト`blocks`に、`*.spec.tsx`は`blocks-editor`に含まれる。React Compilerなしの動作は`BGE_NO_COMPILER=1 yarn test:no-compiler`で確認する
