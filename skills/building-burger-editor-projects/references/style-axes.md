# スタイルオプションのカテゴリの追加

`editing-burger-editor-pages`スキルで使う`style_options_list`が返すのは、エディタのブロックオプションダイアログが選択肢として検出する`--bge-options-<カテゴリ>--<値名>`だけである。検出の対象は、組み込みのCSSと、`burgereditor.config.js`の`stylesheets`に指定したCSSである。新しいカテゴリをエージェントが使えるようにするには、次の規則に従ってCSSに定義し、そのファイルを`stylesheets`に追加する必要がある。

## 定義の方法

次の例は、組み込みの`margin`の定義（`@burger-editor/blocks`の`src/general.css`）を簡略化したものである。

```css
/* 宣言：選択肢とデフォルト値 */
[data-bge-container] {
	--bge-options-margin--normal: 3rem;
	--bge-options-margin--none: 0;
	--bge-options-margin--small: 1rem;
	--bge-options-margin--large: 8rem;
	--bge-options-margin: var(--bge-options-margin--normal); /* デフォルト値 */
}

/* 適用：CSSプロパティへの割り当て */
:where([data-bge-container]) {
	--_margin-block-end: var(--bge-options-margin);
	margin-block-end: var(--_margin-block-end);

	&:where(:last-child) {
		--_margin-block-end: 0;
	}
}
```

1. 選択肢を、`[data-bge-container]`のルールの中に`--bge-options-<カテゴリ>--<値名>: <値>`の形で宣言する。選択肢として検出されるのは、`[data-bge-container]`で宣言した変数だけである。`:root`や`@media`の中に書いた変数は、エディタの選択肢にも`style_options_list`の結果にも含まれない
2. デフォルト値を、`--bge-options-<カテゴリ>: var(--bge-options-<カテゴリ>--<値名>)`の形で宣言する。この宣言がないと、値を指定していないブロックには適用する値がなく、ダイアログは「指定なし」を選択した状態で開く
3. 実際のCSSプロパティに`var(--bge-options-<カテゴリ>)`を割り当てる。エディタは、選択した値を変数としてブロックに書き込むだけなので、この割り当てがないと見た目は変わらない
4. 割り当ては、宣言とは別の`:where([data-bge-container])`のルールに書き、詳細度を0にする。`[data-bge-container]`のルールに直接書くと、`:last-child`で余白をなくすような上書きが適用されなくなる
5. カテゴリ名と値名に`--`を含めない。`--`はカテゴリ名と値名の区切りなので、`--bge-options-`より後に`--`が2つ以上ある名前は、エディタの選択肢にも`style_options_list`の結果にも含まれない
6. カテゴリ名の末尾を`-`にしない。区切りの位置がずれて、たとえばカテゴリ名`foo-`と値名`bar`は、カテゴリ名`foo`と値名`-bar`として扱われる

エージェントが`block_insert`と`block_replace`の`spec.style`に指定する値は、`{ '<カテゴリ>': '<値名>' }`の形になる。ブロックには、`--bge-options-<カテゴリ>: var(--bge-options-<カテゴリ>--<値名>)`として書き込まれる。

## グリッドの折り返し基準幅

`_grid_repeat-min-inline-size`は組み込みのカテゴリで、`auto-fit`と`auto-fill`のグリッドの1列の最小幅を指定する。値を適用するCSSも組み込みなので、選択肢を追加するときは変数を宣言するだけでよい。

```css
[data-bge-container] {
	--bge-options-_grid_repeat-min-inline-size--x-large: 800px;
}
```

エージェントは、`spec.style`に`{ '_grid_repeat-min-inline-size': 'x-large' }`と指定する。

## `stylesheets`への追加

新しいカテゴリを定義したCSSファイルを作成しても、`burgereditor.config.js`の`stylesheets: string[]`に追加しなければ、`style_options_list`の結果に含まれない（エージェントからは、カテゴリが存在しないように見える）。`stylesheets`に指定済みのファイルに追記するだけなら、この作業は必要ない。

## カテゴリ名と値名の付け方

- カテゴリ名は、対応するCSSの性質を表す名前にする。`margin`・`bg-color`・`max-width`・`padding-block`・`padding-inline`・`column-gap`・`row-gap`のように、対象のCSSプロパティ名に近い名前にすると、`editing-burger-editor-pages`スキルを使うエージェントが用途を判断しやすい
- 値名は、相対的な度合い（`none`・`small`・`normal`・`medium`・`large`など）か、色名などの具体的な選択肢の名前にする
- 既存のプロジェクトに新しいカテゴリを追加するときは、既存の名前の付け方（単数形か複数形か、`bg-color`か`background-color`かなど）に合わせる。既存のカテゴリを`style_options_list`で確認してから決定する
