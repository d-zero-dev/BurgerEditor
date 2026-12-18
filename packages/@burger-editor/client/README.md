# @burger-editor/client

[![npm version](https://badge.fury.io/js/@burger-editor%2Fclient.svg)](https://badge.fury.io/js/@burger-editor%2Fclient)

BurgerEditor v3 の管理画面（ブロックを編集する画面）の JavaScript と CSS です。BurgerEditor を埋め込む CMS の管理画面（以下、ホスト）が読み込みます。baserCMS のプラグインもホストの 1 つです。

3.5 系から上げるときは、[3.5 系からの移行](#35-系からの移行)を先に読んでください。3.6.0 から、BgE は jQuery を使わなくなりました。初期化の呼び出し、フォームの送信、プレビューの内容の受け渡し、CSRF トークンの取得は、ホストが受け持ちます。

## ファイル

| `exports`                     | ファイル                           | 内容                                                                         |
| ----------------------------- | ---------------------------------- | ---------------------------------------------------------------------------- |
| `@burger-editor/client`       | `dist/js/admin/burger_editor.js`   | `window.BgE`を作るスクリプト（モジュールではなく、そのまま`<script>`で読む） |
| `@burger-editor/client/style` | `dist/css/admin/burger_editor.css` | 管理画面のスタイル                                                           |

jQuery と jQuery UI は要りません。

## ホストへの組み込み

### 順序

1. 管理画面の DOM（`#bge-config`の設定、`#DefaultBlock`・`#InputArea`のテンプレート、本稿と下書きの領域）を出力する。プレビューのモードや内容を入れる hidden input（`#ContentPreviewMode`など）を使うなら、それもホストが出力する。BgE は作らない
2. `burger_editor.js`を読み込む
3. 各タイプの Addon（`Addon/type/{name}/init.js`）を読み込む。Addon は`BgE.registerTypeModule()`を呼ぶ
4. DOM の準備ができたら、`BgE.registerHooks()`でホストの処理を渡し、`BgE.init()`を呼ぶ

`BgE.init()`は自動では呼ばれません。Addon の登録は`init()`より前に済ませます。`init()`が既存のブロックを読み込むときに、登録されたタイプモジュールを結び付けるためです。

```js
document.addEventListener('DOMContentLoaded', () => {
	BgE.registerHooks({
		getCsrfToken: async (operation) => getTokenFromHost(operation),
		// #ContentPreviewMode は、ホストが出力した hidden input
		onContentAreaChange: (mode) => {
			document.querySelector('#ContentPreviewMode').value = mode;
		},
	});
	BgE.init();
});
```

### `BgE.registerHooks(hooks)`

ホストの処理を渡します。どれも省略できます。もう一度呼ぶと、前に渡したものとマージせずに丸ごと置き換えます。一部だけを変えるときも、すべてを渡し直してください。

- `getCsrfToken(operation)`: ファイルのアップロード（`'upload'`）と削除（`'delete'`）の要求の前に呼ばれ、トークンを返す Promise を返します。トークンは、要求の本文の`_csrfToken`として送られます。複数のファイルを選ぶかドロップすると、ファイルごとに呼ばれます
- `onContentAreaChange(mode)`: 現在の編集領域が決まったときに、`'publish'`か`'draft'`で呼ばれます。`init()`の中で、最後に同期的に`'publish'`で 1 回呼ばれます。下書きのある画面では、その後、本稿と下書きのタブ（`#CbeHonkouBtn`・`#CbeSoukouBtn`）が押されるたびに呼ばれます。選ばれているタブを押したとき、本稿と下書きの間でコピーしたとき（コピー先のタブが押される）、Alt キーを押しながらタブをダブルクリックしたとき（ソース表示の切り替え）も呼ばれます。下書きの無い画面では、`init()`のときの 1 回だけです

`registerHooks()`は`init()`の前に呼びます。`init()`の後に呼んでも、その後の呼び出しには効きますが、`init()`の中の`onContentAreaChange('publish')`は届きません。

`getCsrfToken`の返り値による違いは、次のとおりです。

| 返り値                           | アップロード                                                    | 削除                                                            |
| -------------------------------- | --------------------------------------------------------------- | --------------------------------------------------------------- |
| トークンの文字列                 | `_csrfToken`にトークンを入れて送る                              | `_csrfToken`にトークンを入れて送る                              |
| `undefined`か空文字              | `_csrfToken`を付けずに送る                                      | `_csrfToken`を空文字にして送る                                  |
| reject（例外を投げたときも同じ） | 送らずに`bge-file-upload-error`を`'CSRF token error'`で通知する | 送らずに`bge-file-delete-error`を`'CSRF token error'`で通知する |

`getCsrfToken`を渡さなければ、`undefined`を返したときと同じです。トークンを待つ間に編集ダイアログが閉じたら、要求は送らず、reject しても通知しません。CSRF の検証はホストのサーバーが行います。BgE はトークンを送るだけで、トークンの無い要求も止めません。通知は`BgE.componentObserver`に届きます。編集フォームに`FileUploadMessenger`の部品（`data-bge-class="FileUploadMessenger"`）があれば、そこにメッセージが出ます。

### 保存

`BgE.save()`は、本稿と下書きの内容を、それぞれの hidden input（`#bge-config`の`utility.mainFieldId`・`utility.draftFieldId`）と sessionStorage に書き戻します。フォームは送信しません。ホストは、保存のボタンの処理で、送信の前に`BgE.save()`を呼びます。

```js
document.querySelector('#BtnSave').addEventListener('click', (event) => {
	event.preventDefault();
	BgE.save();
	const button = event.currentTarget;
	// 送信ボタンを渡すと、ボタンの name と value も送られる
	button.form.requestSubmit(button);
});
```

### プレビュー

`BgE.getCurrentContent()`は、現在の編集領域（本稿か下書きのうち、タブで選ばれているほう）の HTML を返します。ホストは、プレビュー用の入力欄を自分で出力し、プレビューを送る前に、そこへ入れます。`init()`の前に呼ぶと例外になります。本稿と下書きのどちらをプレビューするかは、`onContentAreaChange`で知ります。

プレビューを送る処理より先に、内容を入れます。3.5 系までの BgE は、自分のクリックの処理を`#BtnPreview`の処理の先頭に移していました。3.6.0 からは、ホストが順序を決めます。次の例は、キャプチャで登録して、ボタンに登録されたほかの処理より先に入れます。

```js
document.querySelector('#BtnPreview').addEventListener(
	'click',
	() => {
		document.querySelector('[name="data[Page][contents_tmp]"]').value =
			BgE.getCurrentContent();
	},
	{ capture: true },
);
```

## 3.5 系からの移行

### ホスト

3.5 系までは、BgE が次のことを自分で行っていました。3.6.0 からは、ホストが行います。

| 3.5 系まで BgE が行っていたこと                                                                                                                                  | 3.6.0 からホストが行うこと                                                                                                                                                      |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| DOM の準備ができたときに`BgE.init()`を呼ぶ                                                                                                                       | `BgE.registerHooks()`の後に`BgE.init()`を呼ぶ（[順序](#順序)）                                                                                                                  |
| `#PageName`にフォーカスする                                                                                                                                      | 必要なら、ホストがフォーカスする                                                                                                                                                |
| yuga.js が付けるクラス（`.even`・`.odd`・`.empty`・`.firstChild`・`.lastChild`と、`<br>`の`class`）を外す                                                        | yuga.js を使うなら、ホストが外す                                                                                                                                                |
| `#BtnSave`のクリックを上書きし、ローダーを出し、`save()`の後に`#BlogPostMode`を`save`にし、`$.bcToken.check`の後にフォームを送信する                             | 保存のボタンの処理で`BgE.save()`を呼んでから送信する（[保存](#保存)）。ローダー、`#BlogPostMode`の値、送信の前のトークンの確認が要るなら、それもホストが行う                    |
| `data[Page][contents_tmp]`と`data[BlogPost][detail_tmp]`の hidden input を作り、`#BtnPreview`のクリックの最初に、今の内容を入れる                                | プレビュー用の hidden input を出力し、プレビューを送る処理より先に`BgE.getCurrentContent()`を入れる（[プレビュー](#プレビュー)）                                                |
| `#ContentPreviewMode`の hidden input を作り、本稿と下書きの切り替えで`publish`／`draft`を入れる                                                                  | `#ContentPreviewMode`の hidden input を出力し、`onContentAreaChange`で受け取った値を入れる                                                                                      |
| baserCMS の版（`#bge-config`の`cmsVersion`）を見て、アップロードの前に`/baser-core/bc_form/get_token`からトークンを取り、削除の前に`$.bcToken`からトークンを取る | `getCsrfToken`でトークンを返す。`cmsVersion`は、トークンの取得には使われなくなりました                                                                                          |
| `#BtnSave`に付いていたクリックの処理を、すべて外す（`unbind('click')`）                                                                                          | 外しません。baserCMS などが付けた元の処理と、ホストが足した処理の両方が動きます。`preventDefault()`ではほかの処理は止まらないので、元の処理を外すか、ホストの処理の中で扱います |
| タイプ編集ダイアログを閉じるたびに、`body`に付いた jQuery の処理をすべて外す（`$('body').off()`）。タイプの要素に付いた jQuery のクリックの処理も外す            | どちらも外しません                                                                                                                                                              |

#### サーバーとの通信

一覧と削除の要求は、`$.ajax`から`fetch`に変わりました。アップロードは、3.5 系までと同じく`XMLHttpRequest`です。ホストのサーバーが要求の形で処理を分けているなら、確かめてください。

- 一覧と削除の要求に、`X-Requested-With: XMLHttpRequest`が付かなくなりました。`Accept`も、`application/json, text/javascript, */*; q=0.01`ではなく、ブラウザーの既定になりました
- 一覧の要求に、キャッシュを避けるための`_=<時刻>`のクエリーが付かなくなりました（`fetch`の`cache: 'no-store'`で避けます）
- 成功の応答は 2xx で返します。アップロードは、2xx 以外か JSON でない応答を`bge-file-upload-error`（`'Server Error'`）にします（3.5 系までは、2xx 以外でも`error`の無い JSON なら成功として扱い、JSON でなければ例外で止まりました）。削除は、2xx 以外か`1`でない応答を`bge-file-delete-error`（`'Server Error'`）にします（3.5 系までは`1`でない応答だけを空文字で通知しました）。一覧の失敗は、`console.warn`に出ます

#### 公開期間

ブロックの設定の公開期間の入力欄（`data-bge-block-option-scheduled-publishing`）に、jQuery UI の`datepicker()`と`timepicker()`を付けなくなりました。BgE が入力欄の`type`を`date`と`time`に書き換えます。

- ホストは、datepicker と timepicker のプラグインを読み込まなくてよくなりました
- 保存する日時の形式は`YYYY/MM/DD HH:mm`です（3.5 系までは、ホストの datepicker の設定に従いました）。読み込みでは`MM/DD/YYYY`も読めますが、保存し直すと`YYYY/MM/DD`になります。サーバーが日時を読むなら、この形式を扱えるか確かめてください

#### ダイアログの DOM とスタイル

- タイプ編集（`#ContentsEditArea`）・ブロック追加（`#PanelArea`）・ブロック設定（`#BgBlockConfigArea`）のダイアログは、jQuery UI のダイアログ（`.ui-dialog`）から`<dialog class="bge-editor-dialog">`になりました。タイトルの行は`.bge-dialog-titlebar`、ボタンの行は`.bge-dialog-buttons`です
- タイトルは、要素の`data-title`属性から読みます（jQuery UI は`title`属性を読んでいました）
- ブロックをコピーしたときの通知は、jQuery UI のダイアログ（`#bge-dialog`）から`.bge-copy-notice`になりました

### Addon（`Addon/type/{name}/init.js`）

BgE は jQuery のオブジェクトを渡さなくなりました。ホストのページに jQuery があれば、Addon が自分で`$()`を使うことはできます。

| 3.5 系まで                                                                                                                                                                                                             | 3.6.0 から                                                                                                                                                                                                                                 |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `editorDialog.$el`（jQuery）                                                                                                                                                                                           | `editorDialog.el`（HTMLElement）                                                                                                                                                                                                           |
| 編集の部品（`BgE.editorComponent`のクラス）の`$el`                                                                                                                                                                     | `node`（HTMLElement）。部品には`el`はありません                                                                                                                                                                                            |
| 編集ダイアログは jQuery UI のダイアログ（`.ui-dialog`）                                                                                                                                                                | `<dialog>`要素（`.bge-editor-dialog`）。`.ui-dialog`のクラスは付きません（[ダイアログの DOM とスタイル](#ダイアログの-dom-とスタイル)）                                                                                                    |
| `.ui-dialog-buttonset button.last`をクリックして、ダイアログを完了する                                                                                                                                                 | `editorDialog.complete()`を呼びます                                                                                                                                                                                                        |
| `editorDialog.create()`                                                                                                                                                                                                | ありません。ダイアログは作ったときに組み立てられます                                                                                                                                                                                       |
| 編集ダイアログの中で付けたイベントリスナーは、自分で外す                                                                                                                                                               | `editorDialog.signal`（ダイアログを閉じると abort される`AbortSignal`）を`addEventListener`の`signal`に渡せます                                                                                                                            |
| カスタム関数（`data-bge-event`）の第 1 引数は jQuery のイベントで、`e.currentTarget`はその要素                                                                                                                         | 標準の`Event`で、`e.currentTarget`はフォームの要素（`editorDialog.el`、`#ContentsEditArea`）です。`data-bge-event`の要素は`this`で参照します（入れ子の`data-bge-event`では、`e.target.closest('[data-bge-event]')`は内側の要素を返します） |
| カスタム関数は、ダイアログを開いたときに、`data-bge-event`の要素ごとに結び付けた。同じ値の要素が N 個あると、1 回のイベントで N 回呼ばれ、`this`はクリックした要素とは限らない。開いたときに関数が無ければ結び付けない | 1 回のイベントで 1 回呼ばれ、`this`はイベントが起きた要素です。関数は、イベントが起きたときに探します                                                                                                                                      |
| jQuery の`$(el).trigger('addRow')`で、コロンの無い`data-bge-event="addRow"`の関数を呼べた。`focus`・`blur`・`mouseenter`・`mouseleave`のような、バブリングしないイベントでも呼べた                                     | `editorDialog.el`まで届くネイティブのイベントだけで呼ばれます。`el.dispatchEvent(new Event('addRow', { bubbles: true }))`で起こします。バブリングしないイベントの代わりに、`focusin`・`focusout`・`mouseover`・`mouseout`を使います        |
| `module.fire()`がカスタム関数に渡す第 1 引数は jQuery のイベント                                                                                                                                                       | 関数名をイベント名にした、`cancelable`な標準の`Event`です                                                                                                                                                                                  |
| 型（`IBurgerTypeModuleConstructorOption`）の`beforeOpen`は`(editorDialog, type)`。実行時には第 3 引数`data`も渡っていた                                                                                                | 型も`beforeOpen(editorDialog, type, data)`になりました。実行時の振る舞いは変わりません。`data`は、これからフォームに入れるデータで、書き換えるとフォームに入る値が変わります                                                               |
| `$('body').on('bge-file-upload-complete', …)`などで、編集の部品の通知を受け取る                                                                                                                                        | 通知は`body`に出ません。`BgE.componentObserver.on(name, listener, context)`で受け取ります。`context`は`listener`の`this`になります。登録はタイプ編集ダイアログを閉じるとすべて外れるので、ダイアログを開くたび（`open`など）に登録します   |
| `BgE.$originalBlockElementContainer`（jQuery）                                                                                                                                                                         | `BgE.originalBlockElementContainer`（HTMLElement か`null`。`init()`の前は`undefined`）                                                                                                                                                     |
| `FileUploader`の`$container`・`$drop`                                                                                                                                                                                  | ありません                                                                                                                                                                                                                                 |
| `UploadFileList`の`_fileClick(e)`・`_fileDbClick(e)`（jQuery のイベント）                                                                                                                                              | `_fileClick(file)`・`_fileDbClick(file)`（クリックされたファイルの要素）                                                                                                                                                                   |
| `BurgerBlock`の`animate()`                                                                                                                                                                                             | ありません                                                                                                                                                                                                                                 |

カスタム関数が`false`を返すと`preventDefault()`と`stopPropagation()`が呼ばれるのは、3.5 系までと同じです。`data-bge-event`の`click:addRow`はクリックで`addRow`を呼び、コロンの無い`addRow`は`addRow`という名前のイベントで呼びます。これも 3.5 系までと同じです。イベント名を空にした`:addRow`は、3.6.0 からクリックとして扱います（3.5 系までは呼ばれませんでした）。

```js
BgE.registerTypeModule('Table', {
	customFunctions: {
		// <button data-bge-event="click:addRow"> のクリックで呼ばれる。this はそのボタン
		addRow(e, editorDialog, type, module) {
			const row = this.closest('tr');
			row.after(row.cloneNode(true));
			return false;
		},
	},
});
```

`$el`の代わりに`el`を使う例です。

```js
BgE.registerTypeModule('Image', {
	open(editorDialog, type) {
		editorDialog.el.querySelector('[name="bge-imported"]').value = '1';
	},
	change(values, type) {
		if (!values.popup) {
			type.el.querySelector('a')?.removeAttribute('href');
		}
	},
});
```

## ライセンス

Dual Licensed under MIT OR Apache-2.0
