# スタイルの指定方法（余白・背景色・幅・カラム数など）

ブロックの見た目は、次の3つの方法で指定する。3つの指定は、互いに独立している。

1. スタイルオプション：`style: { '<カテゴリ>': '<値名>' }`（CSSカスタムプロパティとしてブロックに書き込まれる）
2. コンテナの種類とオプション：`containerProps.type: 'grid' | 'inline' | 'float'`と、種類ごとのオプション（`columns`・`justify`・`align`など）
3. クラス：`classList: [...]`（クラスの意味は、プロジェクトのCSSや設定で決まる）

**カテゴリと値名はプロジェクトのCSSで定義されるので、実在するものだけを使用する。推測で指定しない。**

## 手順

### 1. 使用できるカテゴリを確認する

```
style_options_list
```

戻り値は`{ axes: { <カテゴリ>: [<値名>, ...] } }`である。エディタのブロックオプションダイアログと同じ規則で検出した選択肢なので、戻り値に含まれないカテゴリと値名は、エディタでも選択できない。プロジェクト独自のカテゴリが含まれないときは、設定の`stylesheets`に指定したCSSを読み込めなかった可能性がある。

`_grid_subgrid-gap`のように`_<コンテナの種類>_`で始まるカテゴリは、その種類のコンテナのブロックだけで使用できる。作成するブロックのコンテナの種類が決まっているときは、`style_options_list { containerType: "grid" }`のように指定すると、その種類で使用できるカテゴリだけが返る。`spec.style`には、接頭辞が付いた名前をそのまま書く（`{ '_grid_subgrid-gap': 'small' }`）。

次の例は、組み込みのCSSが定義しているカテゴリと値名である。プロジェクトによって増減する。

```json
{
	"axes": {
		"max-width": ["full", "large", "normal", "small"],
		"margin": ["large", "none", "normal", "small"],
		"bg-color": ["blue", "gray", "red", "transparent", "white"],
		"padding-block": ["large", "medium", "none", "small"],
		"padding-inline": ["default-gutter", "large", "medium", "none", "small"],
		"column-gap": ["large", "none", "normal", "small"],
		"row-gap": ["large", "none", "normal", "small"],
		"_grid_subgrid-gap": ["large", "none", "normal", "small"],
		"_grid_repeat-min-inline-size": ["large", "medium", "small"]
	}
}
```

`width`・`bgcolor`・`border`というカテゴリは存在しない。似た用途の`max-width`・`bg-color`と混同しない。

### 2. コンテナのレイアウトの選択肢を確認する

```
container_options_list
```

`grid`・`inline`・`float`の、それぞれのオプションが返る。グリッドの自動折り返し（`autoRepeat`）の最小幅は含まれない。最小幅は、`style_options_list`の`_grid_repeat-min-inline-size`で確認し、`spec.style`に書く（例：`{ '_grid_repeat-min-inline-size': 'small' }`）。

### 3. 既存のブロックを参考にする

「ほかのセクションと同じ見た目で」のように指示されたときは、`page_blocks`と`block_get`で類似のブロックを読み取り、`data.style`・`data.classList`・`data.containerProps`の値をそのまま再利用する。これが、プロジェクトの見た目に合わせる最も簡単な方法である。

### 4. `spec`に指定する

```json
{
  "catalog": "image-text",
  "items": [...],
  "containerProps": { "type": "grid", "columns": 2 },
  "style": {
    "margin": "large",
    "bg-color": "blue"
  },
  "classList": ["my-section"]
}
```

- `style`のキーにはカテゴリを、値には値名を書く。`style_options_list`が返す名前をそのまま使用し、`--bge-options-`や`var()`は付けない。ブロックには、`--bge-options-<カテゴリ>: var(--bge-options-<カテゴリ>--<値名>)`の形で書き込まれる
- `classList`には、プロジェクトのCSSか設定に実在するクラスだけを指定する。意味が分からないクラスを独自の判断で追加しない

指示を複数の意味に解釈できるとき（「広めに」が`margin`の`large`か`padding-block`の`large`かなど）は、`style_options_list`にある実在のカテゴリを提示し、ユーザーに質問する。
