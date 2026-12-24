# カルーセルの設計

カルーセルは、設定、編集、公開ページの動作を、複数のパッケージで分担するアイテムである。この文書では、分担と、守らなければならない制約を説明する。実装の詳細は、挙げたシンボルのJSDocとコメントを参照する。

仕様は、利用者向けの文書にある。パターンの設定、`props`、HTMLの前提は[`runtime/docs/carousel-patterns.md`](../../../../runtime/docs/carousel-patterns.md)に、セレクタ、変数、詳細度は[`css/docs/carousel.md`](../../../../css/docs/carousel.md)に書き、この文書では繰り返さない。

## 分担

| 場所                                              | 担当                                                                                                                                         |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `core`の`src/types.ts`                            | 設定の型（`CarouselItemOptions`、`CarouselPatternConfig`）と、パターンに渡す値の型（`CarouselProps`、`CarouselPatternSetup`）                |
| `blocks`の`template.html`                         | 保存するHTMLの形式と、設定のデフォルト値。`blocks`の中では、デフォルト値をほかの場所に書かず、`defaults.ts`がテンプレートから読み取る        |
| `blocks`の`patterns.ts`                           | 設定の`patterns`の検査と解決。組み込みのパターンの名前、`label`、`useProps`                                                                  |
| `blocks`の`definition.ts`と`slides.ts`            | 編集状態との変換（`toEditorState`、`toItemData`）、正規化（`normalizeItemData`）、検証（`validateItemData`）                                 |
| `blocks`の`editor.tsx`                            | 編集画面。選択中のパターンの`useProps`にある設定だけを表示する                                                                               |
| `blocks`の`style.css`                             | 全パターンに共通のレイアウト、実際の表示枚数の計算、組み込みのパターンの操作用の要素のスタイル                                               |
| `file-io`の`resolveConfig()`                      | 設定の読み込み時の検査。使えない`patterns`と、`module`のない独自のパターンを、起動時にエラーにする                                           |
| `local`の`toBrowserConfig()`                      | ブラウザに送信する設定から`module`と`override`を除外する                                                                                     |
| `build`の`generateRuntimeEntry()`                 | 設定から、パターンの`module`を静的にインポートするコードを生成する。組み込みのパターンの名前とモジュールの対応（`BUILT_IN_PATTERN_MODULES`） |
| `runtime`の`src/runtime.ts`                       | 管理する範囲の登録、初期化とクリーンアップの順序                                                                                             |
| `runtime`の`src/carousel/index.ts`                | カルーセルの検索、二重の初期化の防止、パターンの実行と戻り値の検査                                                                           |
| `runtime`の`src/carousel/props.ts`と`patterns.ts` | 保存済みのHTMLからの`CarouselProps`の作成、名前によるパターンの選択、`native`での代用                                                        |
| `runtime`の`src/carousel/<name>.ts`               | 組み込みのパターンの実装                                                                                                                     |

編集画面（`client`と`local`）は`runtime`に依存しないので、プレビューではパターンを実行しない。表示するのはHTMLとCSSだけである。

## 処理の流れ

```mermaid
flowchart TD
    config["burgereditor.config.*<br>itemOptions.carousel.patterns"]
    subgraph edit["編集とエージェントの書き込み（blocks）"]
        resolve["resolveCarouselPatterns()<br>name、label、useProps"]
        normalize["normalizeItemData()<br>パターン名の記録と、usePropsにない設定のリセット"]
    end
    subgraph bundle["公開ページのビルド（build）"]
        entry["generateRuntimeEntry()<br>moduleの静的なインポート"]
    end
    subgraph page["公開ページ"]
        html["保存済みのHTML<br>data-bge-*、--per-view"]
        css["blocksのCSS<br>レイアウトと実際の表示枚数"]
        init["initBurgerEditorRuntime()<br>CarouselPropsの作成とパターンの選択"]
        pattern["パターン<br>CarouselPatternSetup"]
    end
    config --> resolve
    resolve --> normalize
    normalize --> html
    config --> entry
    entry -->|"パターンの関数"| init
    html --> css
    html --> init
    init --> pattern
    css -.->|"--bge-carousel-per-view"| pattern
```

編集と公開ページは、設定と、保存済みのHTMLだけでつながる。編集した環境と、公開ページをビルドした環境で設定が異なることがあるので、`runtime`は、登録されていないパターン名を受け取ることを前提とする。

## 制約

### 保存するHTML

- 同じ値を2か所に保存しない。表示枚数を保存するのは、`style`の`--per-view`だけである。エージェントの書き込みでは`toItemData`を実行しないので、2か所に保存すると食い違う。`data-bge-*`属性にしないのは、属性値をCSSの計算に使えないためである（型付きの`attr()`はBaselineではない）
- パターン名は、`normalizeItemData`が保存のたびに必ず記録する（空なら設定の先頭のパターン名を使う）。名前が記録されていないと、設定の順序を変えたときに、保存済みのカルーセルの動作が変わる
- 登録済みのパターンの場合は、`normalizeItemData`が、`useProps`にない設定をテンプレートの値に戻す。パターンを切り替えた後に、使われない値を残さないためである。未登録のパターンと、使えない設定（`carouselPatternsOf()`の`fallback`）では戻さない。設定の誤りや一時的な削除で、保存済みの値を失わないようにするためである
- スライドの画像は`image`と同じ`<picture data-bge-list>`で、frozen-pattyでは入れ子のリスト（スライドごとの画像の配列）になる
- スライドの名前（キャプションまたは`alt`）と、リンクとポップアップの`alt`は必須である。この条件は、`toItemData`と、エージェントの書き込みで使う`validateItemData`の両方で検証する。保存済みのHTMLは検証しない
- `normalizeItemData`は、ポップアップとリンク先の設定から`node`、`command`、`target`を求めて上書きする。検証の対象は、上書きした後のデータである。値の求め方と理由は`image`の`wrapperOf`のJSDocを、Node側のDOMにない`button.command`を書き込む方法は`frozen-patty`の`specificProp`のコメントを参照する

### 公開ページの動作

- `runtime`はどのパッケージにも依存しないので、`CarouselProps`、`CarouselPatternSetup`、`CarouselPatternConfig`は、`core`と`runtime`で同じ型を別々に宣言する。型同士は照合できない。代わりに`runtime/src/runtime.spec.ts`で、実際のテンプレートで保存したHTMLから、`runtime`が`CarouselProps`の全項目を読み取れることを、値で検査する
- 保存されていない値と無効な値の代わりに使うデフォルト値は、同じ理由で、`runtime`の`props.ts`にも書いている。`template.html`のデフォルト値を変更したら、`props.ts`も変更する
- `runtime`はパターンの実装を自分ではインポートせず、渡された関数だけを実行する。組み込みのパターンも、パターンごとに別のエントリーポイント（`@burger-editor/runtime/carousel/<name>`）で公開する。公開ページのバンドルに、使わないパターンを含めないためである
- 実装のないパターンは、`BUILT_IN_CAROUSEL_PATTERNS`に含めない。編集者が、動作しないパターンを選べるようになるためである。名前だけが決まっているものは`UNIMPLEMENTED_BUILT_IN_NAMES`に書き、設定に書かれたときのエラーメッセージで区別する

### CSS

- 操作用の要素のスタイルは、`data-bge-pattern`で組み込みのパターンに限定する。限定しないと、操作用の要素を生成するほかのパターンで、要素が重複する
- スクロールバーを非表示にするのは、操作用の要素が必ず表示される条件の中だけにする
- 実際の表示枚数は、`style.css`が、`--per-view`とプロジェクトのCSSで指定した上限`--bge-carousel-max-per-view`から計算し、`--bge-carousel-per-view`に設定する。表示枚数が必要なパターンは、この計算結果を読み取る。計算式を2か所に書かない
- グリッドの領域名と`--bge-carousel-*`の変数は、独自のパターンも使えることを、利用者向けの文書で公開している。名前を変えたり、宣言を特定のパターンだけに限定したりすると、独自のパターンが動作しなくなる
- 次の変数は、`@property`で型を登録する：スライドの余白、実際の表示枚数、ドットの大きさ・クリックできる範囲・枠線の太さ・角丸、矢印の記号。単位なしの`0`や不正な値で、変数を使う宣言全体が無効になるのを防ぎ、パターンが計算後の数値を読み取れるようにするためである。変数ごとの理由は、`style.css`のコメントを参照する。矢印の記号の`syntax`に指定した`<string>`と`<url>`は、Chromium 161・Firefox 162・WebKit 27.2で有効になることを確認している

## 組み込みのパターンを追加するとき

次の順に変更する。`build/src/generate.spec.ts`は、3と4の一覧の食い違いと、4のモジュール指定子が`runtime/package.json`の`exports`にないことを検出する。`runtime/vite.config.ts`の`entry`の書き忘れは検出しないので、ビルド後に`runtime/dist/carousel/<name>.js`があることを確認する。

1. `runtime/src/carousel/<name>.ts`に実装を書き、デフォルトエクスポートする
2. `runtime/vite.config.ts`の`entry`と、`runtime/package.json`の`exports`に、`./carousel/<name>`を追加する
3. `blocks`の`BUILT_IN_CAROUSEL_PATTERNS`に、名前、`label`、`useProps`を追加する。`UNIMPLEMENTED_BUILT_IN_NAMES`に同じ名前があれば削除する。設定の`patterns`を省略したプロジェクトの編集画面にも表示される
4. `build`の`BUILT_IN_PATTERN_MODULES`に、名前とモジュール指定子を追加する
5. 操作用の要素にスタイルが必要なら、`style.css`に、`data-bge-pattern`で限定して追加する
6. 利用者向けの文書を更新する。`runtime/docs/carousel-patterns.md`の「組み込みのパターン」に一覧の行とパターンの節を、スタイルを追加したら`css/docs/carousel.md`の「組み込みのパターン」にも節を追加する。どちらの文書も、「全パターン共通」の節には、特定のパターンの説明を書かない
7. テストを追加する。初期化とクリーンアップは`runtime/src/runtime.spec.ts`に、CSSは`style.spec.ts`に書く。`patterns.spec.ts`と`build/src/generate.spec.ts`には、組み込みのパターンの一覧を期待値に書いたテストがあるので、期待値も更新する
8. Storybookの`Public/Carousel`にストーリーを追加する

## 文書とサンプルの更新

- `style.css`のセレクタ、変数、詳細度を変更したときは、`css/docs/carousel.md`の表と図（`css/docs/images/`）と、`runtime/docs/carousel-patterns.md`の「パターンとCSS」を更新する
- 利用者向けの文書のサンプルと、Storybookの`Public/Carousel`のサンプルは、同じコードにする。食い違いは`scripts/carousel-doc-samples.spec.mjs`で検出する
