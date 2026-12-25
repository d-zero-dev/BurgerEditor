# UIのカスタマイズ

`<bge-wysiwyg-editor>`のUIを拡張・カスタマイズするときのガイドです。

## 前提：状態は子要素の`<bge-wysiwyg>`が保持する

`<bge-wysiwyg-editor>`は、ツールバーとモード切り替えUIを含む親要素です。内容の編集は、内部の子要素`<bge-wysiwyg>`が処理します。

```
<bge-wysiwyg-editor>
  ├─ 書式ボタン（太字、斜体など）
  ├─ モード切り替えUI（HTMLモードボタン。experimental.textOnlyModeが有効なときはセレクトボックス）
  └─ <bge-wysiwyg>（内容の編集）
```

`mode`、`hasStructureChange`、エディタの状態は、すべて`<bge-wysiwyg>`が保持します。追加するUIでは、これらの状態を別に保持しないでください。状態は子要素から読み取り、子要素が発火するイベント（[カスタムイベント](./EVENTS.md)を参照）に合わせてUIを更新します。

```typescript
const wysiwygElement = editorElement.querySelector('bge-wysiwyg');
wysiwygElement.mode; // 'wysiwyg' | 'html' | 'text-only'
wysiwygElement.hasStructureChange; // boolean
wysiwygElement.isActive('bold'); // boolean
```

## UI要素とイベントのマッピング

組み込みのUI要素が、どのタイミングで状態を更新するかを示します。同じ種類のUIを追加するときは、同じタイミングで更新してください。

| UI要素                                            | 更新のタイミング                      | 理由                                                                                                                                                                   |
| ------------------------------------------------- | ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 書式ボタン（`aria-pressed`と`disabled`）          | `transaction`と`bge:structure-change` | 選択範囲や書式の変化と、HTMLモードでの`hasStructureChange`の変化の、両方を反映するため                                                                                 |
| 書式ボタン（`disabled`）                          | モード切り替えUIを操作した直後        | `bge:structure-change`は、モードを切り替えるたびに発火するわけではないので、切り替えに成功した時点で直接更新する                                                       |
| セレクトボックス（値）                            | `bge:structure-change`と`change`      | モードの切り替えが拒否されたときに、表示する値を実際の`mode`に戻すため                                                                                                 |
| セレクトボックス（`wysiwyg`の選択肢の`disabled`） | `bge:structure-change`                | デザインモードで表示できない構造があるときに、デザインモード（`'wysiwyg'`）を選択できないようにするため                                                                |
| HTMLモードボタン（`aria-pressed`）                | `bge:structure-change`と`command`     | ボタンを操作したときのほかに、子要素が自動でHTMLモードに切り替えたとき（内容が空の状態で、デザインモードで表示できない構造が代入されたとき）も、押下状態を更新するため |
| HTMLモードボタン（`disabled`）                    | `bge:structure-change`と`command`     | HTMLモード（`'html'`）の内容に、デザインモードで表示できない構造があると、デザインモードに戻れないため                                                                 |

### 書式ボタンを複数のタイミングで更新する理由

書式ボタンの状態は、次の2つの場合に変わります。

1. エディタの状態が変わったとき（`transaction`イベント）。テキストの入力、書式の変更、カーソルの移動によって、ボタンの押下状態（`aria-pressed`）と、使えるかどうか（`disabled`）が変わります
2. モードが変わったとき。HTMLモード（`'html'`）とテキスト編集モード（`'text-only'`）では、すべての書式ボタンを無効（`disabled`）にします。デザインモード（`'wysiwyg'`）に戻ると、エディタの状態に応じて有効か無効にします

`bge:structure-change`は、`hasStructureChange`の値が変わったときだけ発火し、モードを切り替えただけでは発火しません。そのため、モードの変化は、モード切り替えUIのイベント（HTMLモードボタンの`command`、セレクトボックスの`change`）の後に、`wysiwygElement.mode`を読み取って反映します。

サブクラスで`super.connectedCallback()`の後に登録したリスナーは、組み込みのハンドラより後に実行されます。その時点の`mode`は、切り替え後の値です。

## 初期化パターン

サブクラスでUIを追加するときは、次の順序で初期化します。

1. 子要素`<bge-wysiwyg>`への参照を取得する
2. `AbortController`の`signal`を渡して、イベントリスナーを登録する
3. リスナーを登録した後に、子要素の現在の状態を読み取ってUIを初期化する
4. 要素がDOMから外れたら、`abort()`でリスナーをまとめて解除する

組み込みの`<bge-wysiwyg-editor>`も、同じ方法でリスナーを管理しています。切断されたかどうかは、`queueMicrotask`で遅らせて判定します。切断した直後に同じ処理の中で再接続した場合（DOM内の移動）は、リスナーの解除も再登録も行いません。

```typescript
class CustomWysiwygEditor extends BgeWysiwygEditorElement {
	#abortController: AbortController | null = null;

	connectedCallback() {
		super.connectedCallback();

		// DOM内の移動による再接続では、組み込みのUIも再初期化されないので、何もしない
		if (this.#abortController && !this.#abortController.signal.aborted) {
			return;
		}
		const abortController = new AbortController();
		this.#abortController = abortController;
		const { signal } = abortController;

		// 1. 子要素への参照を取得する
		const wysiwygElement = this.querySelector('bge-wysiwyg');

		// 2. イベントリスナーを登録する
		wysiwygElement.addEventListener(
			'transaction',
			(event) => {
				// event.detail.stateでボタンの状態を更新する
			},
			{ signal },
		);
		wysiwygElement.addEventListener(
			'bge:structure-change',
			(event) => {
				// wysiwygElement.modeとevent.detail.hasStructureChangeでUIを更新する
			},
			{ signal },
		);

		// 3. リスナーを登録した後に、子要素の現在の状態を読み取ってUIを初期化する
		syncUI(wysiwygElement);
	}

	disconnectedCallback() {
		super.disconnectedCallback();

		// 4. 実際に切断されたときだけ、リスナーを解除する
		const abortController = this.#abortController;
		queueMicrotask(() => {
			if (!this.isConnected) {
				abortController?.abort();
			}
		});
	}
}
```

### イベントリスナーを登録した後に初期化する理由

`<bge-wysiwyg>`は、初期化の途中で状態を変更することがあります。たとえば、デザインモードで表示できない構造が初期値に含まれていると、HTMLモードで開き、`bge:structure-change`を発火します。

リスナーを登録する前に状態を読み取ると、読み取ってから登録するまでの間に起きた変化を検出できず、UIが古い状態のまま残ります。先にリスナーを登録してから現在の状態を読み取れば、状態がいつ変わっても、UIは最終的に子要素の状態と一致します。

## よくある間違いと解決策

### 一部のイベントしか監視していない

UI要素に必要なイベントの一部しか監視していないと、ダイアログを表示したときやモードを切り替えたときに、UIが正しく更新されません。たとえば、書式ボタンで`transaction`イベントだけを監視すると、HTMLモードに切り替えても無効になりません。

```typescript
// 誤り：transactionイベントしか監視していない
wysiwygElement.addEventListener('transaction', (event) => {
	button.ariaPressed = String(event.detail.state.bold.active);
});
// 結果：HTMLモードに切り替えても、ボタンは有効のまま
```

[UI要素とイベントのマッピング](#ui要素とイベントのマッピング)を参照し、必要なイベントをすべて監視してください。

```typescript
// 正しい例：エディタの状態とモードの、どちらが変わっても更新する
const sync = () => {
	button.ariaPressed = String(wysiwygElement.isActive('bold'));
	button.disabled = wysiwygElement.mode !== 'wysiwyg';
};
wysiwygElement.addEventListener('transaction', sync, { signal });
wysiwygElement.addEventListener('bge:structure-change', sync, { signal });
// モード切り替えUIの操作後に更新する（組み込みのハンドラの後に実行される）。
// HTMLモードボタンはcommand、textOnlyModeのセレクトボックスはchange
this.addEventListener('command', sync, { signal });
this.addEventListener('change', sync, { signal });
```

### イベントリスナーを登録する前に初期化している

イベントリスナーを登録する前に子要素の状態を読み取ると、ダイアログを表示した直後だけ、UIの状態が誤っていることがあります。その後のイベントでは、正しく更新されます。

```typescript
// 誤り：イベントリスナーを登録する前に初期化している
modeIndicator.textContent = wysiwygElement.mode;

wysiwygElement.addEventListener('bge:structure-change', () => {
	modeIndicator.textContent = wysiwygElement.mode;
});
// 結果：読み取ってから登録するまでの間に起きた変化が、反映されないことがある
```

イベントリスナーを登録した後に初期化してください。詳細は、[初期化パターン](#初期化パターン)を参照してください。

```typescript
// 正しい例：イベントリスナーを登録した後に初期化する
wysiwygElement.addEventListener(
	'bge:structure-change',
	() => {
		modeIndicator.textContent = wysiwygElement.mode;
	},
	{ signal },
);

modeIndicator.textContent = wysiwygElement.mode;
```

### イベントで一部のプロパティしか更新していない

イベントハンドラで関連するプロパティをすべて更新しないと、モードを切り替えたときに、UIの一部だけが古い状態のまま残ります。たとえば、セレクトボックスの選択肢の`disabled`だけを更新し、セレクトボックスの`value`を更新していない場合です。

```typescript
// 誤り：wysiwygOptionのdisabledしか更新していない
wysiwygElement.addEventListener('bge:structure-change', (event) => {
	wysiwygOption.disabled = event.detail.hasStructureChange;
	// modeSelector.valueを更新していない
});
// 結果：デザインモードへの切り替えが拒否されても、セレクトボックスの表示は「デザインモード」のまま
```

関連するプロパティを、すべて更新してください。

```typescript
// 正しい例：関連するプロパティをすべて更新する
wysiwygElement.addEventListener('bge:structure-change', (event) => {
	wysiwygOption.disabled = event.detail.hasStructureChange;
	modeSelector.value = wysiwygElement.mode; // 表示する値も更新する
});
```

## デバッグのヒント

UIが正しく更新されないときは、次の点を確認してください。

### イベントが発火しているか

```typescript
wysiwygElement.addEventListener('transaction', (e) =>
	console.log('transaction', e.detail),
);
wysiwygElement.addEventListener('bge:structure-change', (e) =>
	console.log('structure-change', e.detail),
);
```

`bge:structure-change`は、`hasStructureChange`の値が変わったときだけ発火します。モードを切り替えても発火しないのは、正常な動作です。

### 子要素の状態が正しいか

```typescript
console.log('mode:', wysiwygElement.mode);
console.log('hasStructureChange:', wysiwygElement.hasStructureChange);
```

### イベントリスナーの登録と初期化の順序が正しいか

- イベントリスナーを登録する前に、UIを初期化していないか
- `connectedCallback()`の中の処理の順序が正しいか
- `abort()`を呼び出した後の`AbortController`の`signal`を渡していないか

## カスタムUIの追加例

次の例は、[初期化パターン](#初期化パターン)の`connectedCallback()`の中の、`signal`を取得した後に書きます。

### 例1：ツールバーボタンの追加

サブクラスで独自のボタンを追加する、利用者向けの例です。組み込みのTipTap拡張とツールバーボタンをこのパッケージに追加する手順（コントリビューター向け）は、[`.claude/skills/tiptap-extension/SKILL.md`](../../../../.claude/skills/tiptap-extension/SKILL.md)を参照してください。

```typescript
// 子要素への参照を取得する
const wysiwygElement = this.querySelector('bge-wysiwyg');

// カスタムボタンを作成する。組み込みのボタンと同じように、
// 押したときの処理は、Invoker Commands API（commandとcommandfor）で指定する。
// command属性がないと、ボタンを押しても何も実行されない
const customButton = document.createElement('button');
customButton.type = 'button';
customButton.textContent = 'Custom';
customButton.setAttribute('command', '--custom-action');
customButton.setAttribute('commandfor', this.id);

const syncCustomButton = () => {
	customButton.ariaPressed = String(wysiwygElement.isActive('myMark'));
	customButton.disabled = wysiwygElement.mode !== 'wysiwyg';
};

// イベントリスナーを登録する（初期化の前）
this.addEventListener(
	'command',
	(event) => {
		if (event.command === '--custom-action') {
			// カスタムアクションを実行する
		}
		// 組み込みのモード切り替え（--wysiwyg-html-mode）の後にも、状態を更新する
		syncCustomButton();
	},
	{ signal },
);
wysiwygElement.addEventListener('transaction', syncCustomButton, { signal });
wysiwygElement.addEventListener('bge:structure-change', syncCustomButton, { signal });
// textOnlyModeのセレクトボックスでモードを切り替えた後にも、状態を更新する
this.addEventListener('change', syncCustomButton, { signal });

// 初期状態を設定する（イベントリスナーを登録した後）
syncCustomButton();

// ツールバーに追加する
this.querySelector('[data-bge-toolbar-group]').append(customButton);
```

この例のように、ツールバーの1つ目の`[data-bge-toolbar-group]`に追加したボタンには、矢印キーで移動できます。追加の設定は必要ありません。`focusgroup`に対応したブラウザでは、このボタンは独立したタブストップになりません。

`<select>`や入力欄のように、矢印キーを操作に使う要素を追加するときは、`focusgroup="none"`を付けた要素で囲んでください。囲まれた`<select>`や入力欄は、独立したタブストップになります。その後ろにあるボタン（HTML Modeなど）も、別のタブストップになります。

### 例2：現在のモードを示す要素の追加

```typescript
const wysiwygElement = this.querySelector('bge-wysiwyg');

// 現在のモードを示す要素を作成する
const indicator = document.createElement('div');
indicator.className = 'mode-indicator';

const syncIndicator = () => {
	indicator.textContent = `Current mode: ${wysiwygElement.mode}`;
	indicator.dataset.hasStructureChange = String(wysiwygElement.hasStructureChange);
};

// イベントリスナーを登録する
wysiwygElement.addEventListener('bge:structure-change', syncIndicator, { signal });
this.addEventListener('command', syncIndicator, { signal });
this.addEventListener('change', syncIndicator, { signal });

// 初期状態を設定する
syncIndicator();

// DOMに追加する
this.append(indicator);
```

## ベストプラクティス

### 状態は子要素から読み取る

親要素に状態を複製せず、常に子要素から読み取ります。

```typescript
// 正しい例
const currentMode = wysiwygElement.mode;

// 誤り
this.currentMode = 'wysiwyg'; // 子要素の状態と一致しなくなる
```

### イベントに合わせて更新する

ポーリングやタイマーは使わず、イベントが発火したときに更新します。

```typescript
// 正しい例
wysiwygElement.addEventListener('bge:structure-change', () => {
	updateUI();
});

// 誤り
setInterval(() => {
	const mode = wysiwygElement.mode;
	updateUI();
}, 100);
```

### 必要なイベントをすべて監視する

[UI要素とイベントのマッピング](#ui要素とイベントのマッピング)を参照し、必要なイベントをすべて監視します。

### イベントリスナーを登録した後に初期化し、切断時に解除する

[初期化パターン](#初期化パターン)に従って初期化し、`AbortController`でリスナーを解除します。

## 関連ドキュメント

- [カスタムイベント](./EVENTS.md)：イベントの仕様と、発火するタイミング
- [APIリファレンス](./API.md)：プロパティ、メソッド、属性の仕様
