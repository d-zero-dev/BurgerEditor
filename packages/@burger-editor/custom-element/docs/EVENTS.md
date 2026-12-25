# カスタムイベント

`<bge-wysiwyg-editor>`の内部にある`<bge-wysiwyg>`要素は、次のカスタムイベントを発火します。どちらも`bubbles: true`と`composed: true`を指定しているので、`<bge-wysiwyg-editor>`とその祖先の要素でも受け取れます。

## `transaction`イベント

TipTapのトランザクションごとに発火します。

### 発火するタイミング

- テキストを入力したとき
- 書式を変更したとき（太字、斜体など）
- カーソルの位置か選択範囲を変更したとき
- 内容を追加、削除、または置き換えたとき（HTMLモードからデザインモードに戻り、内容が反映されたときを含む）

### 用途

書式ボタン（太字、斜体など）の押下状態と、有効・無効を更新するために使います。

### イベントの詳細

`event.detail.state`は、ツールバー向けの状態を表すオブジェクト（`Record<EditorNode, NodeState>`）です。ノードとマークごとに`{ active: boolean; disabled: boolean }`を含みます。TipTapとProseMirrorの`EditorState`とは異なります。

キーは次のとおりです。

- テキスト装飾：`bold`、`italic`、`underline`、`strike`、`subscript`、`superscript`、`code`
- リンク：`link`、`buttonLikeLink`
- ブロック要素：`blockquote`、`note`、`flexBox`、`image`
- リスト：`bulletList`、`orderedList`、`listIndent`、`listOutdent`
- 見出し：`h1`〜`h6`
- 段落の配置：`alignStart`、`alignCenter`、`alignEnd`

`listIndent`と`listOutdent`には押下状態がないので、`active`は常に`false`です。`disabled`だけを使います。

ここにない拡張の状態は、`wysiwygElement.isActive(name)`で取得します。

### 使用例

```typescript
const wysiwygElement = editor.querySelector('bge-wysiwyg');
wysiwygElement.addEventListener('transaction', (event) => {
	const { active, disabled } = event.detail.state.bold;
	boldButton.ariaPressed = String(active);
	boldButton.disabled = disabled;
});
```

## `bge:structure-change`イベント

`hasStructureChange`の値が変わったときに発火します。`hasStructureChange`は、デザインモードで表示できない構造が、HTMLモードの内容に含まれるかどうかを表します。値が変わらなければ、モードを切り替えても発火しません。

### 発火するタイミング

- 初期値にデザインモードで表示できない構造が含まれていて、HTMLモードで開いたとき（`false` → `true`）
- 内容が空のデザインモードのエディタで、`value`（または親の`innerHTML`）に、デザインモードで表示できない構造を代入し、HTMLモードに切り替わったとき（`false` → `true`）。文書に接続した後の代入でも発火します
- HTMLモードで入力またはフォーカスアウトした結果、値が変わったとき
- HTMLモードからデザインモード（`'wysiwyg'`）への切り替えが、表示できない構造のために拒否されたとき（それまでの値が`false`だった場合）
- HTMLモードに切り替えた時点で、値が変わったとき
- デザインモードに戻り、値が`false`になったとき（`true` → `false`）

HTMLモードで`value`に代入しても、`hasStructureChange`は再計算されないので、発火しません。再計算するのは、入力、フォーカスアウト、モードの切り替えのときです。

### 用途

- デザインモード（`'wysiwyg'`）に切り替えるUIの有効化と無効化
- HTMLモードで`hasStructureChange`の値が変わったときの、書式ボタンとモード切り替えUIの更新

モードの変化を検知する用途には使えません。組み込みのUIは、モードを切り替える操作（HTMLモードボタンの`command`、セレクトボックスの`change`）の直後に`mode`を読み取り、表示を更新します（[UI要素とイベントのマッピング](./CUSTOMIZATION.md#ui要素とイベントのマッピング)を参照）。

### イベントの詳細

`event.detail.hasStructureChange`は、変わった後の`hasStructureChange`の値（`boolean`）です。

### 使用例

```typescript
const wysiwygElement = editor.querySelector('bge-wysiwyg');
wysiwygElement.addEventListener('bge:structure-change', (event) => {
	console.log('Structure change:', event.detail.hasStructureChange);
	console.log('Current mode:', wysiwygElement.mode);
	// モード切り替えUIとボタンの状態を更新する
});
```

## イベント監視のパターン

UI要素ごとに監視するイベント、リスナーを登録する順序、解除する方法は、[UIのカスタマイズ](./CUSTOMIZATION.md)を参照してください。

- [UI要素とイベントのマッピング](./CUSTOMIZATION.md#ui要素とイベントのマッピング)
- [初期化パターン](./CUSTOMIZATION.md#初期化パターン)

## 関連ドキュメント

- [UIのカスタマイズ](./CUSTOMIZATION.md)：UIを拡張するときのイベント監視のパターン
- [APIリファレンス](./API.md)：プロパティ、メソッド、属性の仕様
