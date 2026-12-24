# BurgerEditor v4アーキテクチャ

この文書は、コードのどこをどの順に読めばよいかを示す索引である。実装の解説はしない。実装の詳細は各ソースのJSDocを、パッケージの使い方は各パッケージのREADMEを参照する。コードの場所はファイルへのリンクではなくシンボル名で示すので、エディタのシンボル検索か`git grep`で探す。

この文書と実装が食い違っているときは、実装の詳細なら実装を正としてこの文書を修正する。依存の向きや不変条件が食い違っているときは、実装が設計に違反していないかを先に調べる。

## 全体像

BurgerEditorは、CMSに埋め込むHTMLブロックエディタである。UIを持たないヘッドレスな`core`を中心に、ブラウザ側（React UI、TipTapのWeb Components）とNode.js側（ファイルI/O、CLI、ローカルCMS、MCPサーバー）のパッケージに分かれている。

```mermaid
graph TD
    %% A --> Bは「AがBに依存する」（dependenciesとpeerDependencies）。
    %% 各package.jsonを正とし、CIのyarn verify:architecture-graphで図と照合する
    utils["utils"]
    frozenpatty["frozen-patty"]
    core["core"]
    customelement["custom-element"]
    client["client"]
    blocks["blocks"]
    migrator["migrator"]
    legacy["legacy"]
    inspector["inspector"]
    fileio["file-io"]
    cli["cli"]
    local["local"]
    mcpserver["mcp-server"]
    css["css"]
    runtime["runtime"]
    build["build"]
    storybook["storybook"]

    frozenpatty --> utils
    core --> frozenpatty
    core --> utils
    customelement --> utils
    client --> core
    client --> customelement
    client --> migrator
    client --> utils
    blocks --> client
    blocks --> core
    blocks --> utils
    migrator --> core
    migrator --> legacy
    migrator --> utils
    inspector --> core
    fileio --> blocks
    fileio --> core
    cli --> blocks
    cli --> core
    cli --> fileio
    cli --> frozenpatty
    local --> blocks
    local --> cli
    local --> core
    local --> fileio
    local --> inspector
    mcpserver --> cli
    mcpserver --> core
    mcpserver --> fileio
    mcpserver --> legacy
    mcpserver --> migrator
    mcpserver --> utils
    build --> blocks
    build --> fileio
    build --> runtime
    storybook --> blocks
    storybook --> client
    storybook --> core
    storybook --> css
    storybook --> customelement
    storybook --> local
    storybook --> runtime
```

| パッケージ       | 実行環境      | 役割                                                                                                                                   |
| ---------------- | ------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `utils`          | 共通          | 日付やMarkdown変換などの汎用関数                                                                                                       |
| `frozen-patty`   | 共通          | `data-*`属性によるHTMLとデータの相互変換（テンプレートエンジンは使わない）                                                             |
| `core`           | ブラウザ/Node | エディタエンジン`BurgerEditorEngine`、ブロックとアイテムのモデル、UI状態ストア、コマンドバス                                           |
| `custom-element` | ブラウザ      | TipTapによる`<bge-wysiwyg>`と`<bge-wysiwyg-editor>`                                                                                    |
| `client`         | ブラウザ      | `core`のUIのReact実装。アイテムエディタ用のコンポーネントを`client/ui`で公開する                                                       |
| `blocks`         | ブラウザ/Node | 標準アイテムとカタログ。エントリーポイントは、メイン（Nodeでも読み込める）と`blocks/editor`（ブラウザ専用）の2つ                       |
| `migrator`       | ブラウザ/Node | バージョン間の移行。現在の機能は、v3のブロックのHTMLの生成だけである                                                                   |
| `legacy`         | 共通          | v3互換のための定義                                                                                                                     |
| `inspector`      | Node          | 保存済みHTMLの検査とCSS変数の検索                                                                                                      |
| `file-io`        | Node          | 設定ファイルの解決、ページの読み書き、論理パスの解決、Nodeで`core`を実行するためのDOM                                                  |
| `cli`            | Node          | AIエージェント向けにJSONを出力するCLIと、エージェント向けツールの定義                                                                  |
| `local`          | Node+ブラウザ | ローカルのファイルを編集するCMS（`bge`コマンド）と、エージェントの編集をブラウザに中継するAgent Hub                                    |
| `mcp-server`     | Node          | MCPサーバー（`bge-mcp-server`）。v3互換ツールと、`cli`のエージェント向けツールを登録する                                               |
| `css`            | 配布物        | `blocks`のCSSをまとめた配布用パッケージ                                                                                                |
| `runtime`        | ブラウザ      | 公開ページで動作するランタイム（画像のポップアップ、カルーセル、アイテムに挿入されたブロック構造の削除）。ほかのパッケージに依存しない |
| `build`          | Node          | 公開ページ用の`runtime`の初期化コードを設定から生成する、Viteとesbuildのプラグイン                                                     |
| `storybook`      | 開発用        | 編集UIと公開ページの表示を確認するカタログ（private。ほかのパッケージからは依存されない）                                              |

## 境界と責務

1つの概念は、1つのパッケージだけで定義する。ほかのパッケージはその定義を使い、同じものを独自に実装しない。

- エンジンとUIの間のインターフェースは`core`で定義し、`client`で実装する。
  - `core`は特定のUIフレームワークを前提としない。UIに実装を求めるのは`BurgerEditorView`（編集エリアごとのホストを作成する`createAreaHost()`）だけで、`core`が操作するのは、返された`containerElement`の内側だけである。
  - どのダイアログを開いているか、処理中か、HTMLソースを編集中かは、`engine.uiState`（`UIStateStore`）で管理する。UIはこの状態を購読して描画する。これらの表示を切り替えるために、`core`がUIの関数を呼び出すことはない。
  - Reactによる実装は`client`の`createReactView()`である。Reactのルートはエンジンごとに1つで、ダイアログはその中に直接描画し、編集エリアはポータルで描画する。例外は`attachDraftSwitcher()`で、ホスト側の任意の位置に配置できるように独立したルートを作成する。
- UIからエンジンを操作するときは、必ずコマンドを使う。コマンドの種類は`core`の`BGE_COMMAND`で、各コマンドの処理は`client`の`registerEngineCommands()`で定義する。ボタンは、`commandfor`属性でコマンドバスを、`command`属性でコマンドを指定する。
- アイテムは`core`の`createItem()`で定義する。定義（テンプレート、`toEditorState`、`toItemData`）はReactに依存せず、編集UIの`Editor`だけがReactに依存する。`blocks`ではこの2つを別のファイルに分け、メインのエントリーポイントからReactが読み込まれないようにしている。`toItemData`が例外をスローすると、編集内容は確定されない（ダイアログは開いたままで、理由を表示する）。ただし、`toItemData`を実行するのは編集画面だけなので、書き込みの方法によらず守る規則は次の2つのフックに書く。
  - `normalizeItemData`は、保存する値を正規化する。データからHTMLを生成する直前に、`core`の`importItemHtml`（`Item.import`と、`cli`によるエージェントの書き込みが使う）と`render()`が実行する。HTMLを直接受け取る書き込みでは、HTMLからアイテムのデータを読み取って実行する。担当するのは、`core`の`engine.commitSourceEdit()`（HTMLソースの編集の確定）、`cli`の`applyBlockOpToHtml`（ディスクへの書き込み）と`normalizeBlockOp`（ブラウザへの中継）である。v3互換の`migrator`の`createBlock`だけは実行しない（v3のテンプレートは`<source>`を生成しない）。
  - `validateItemData`は、保存してはならない状態を検出し、理由の文の配列を返す。`normalizeItemData`の後に実行する。`toItemData`がスローする理由も同じ関数から取得し、理由を2か所に書かない。エージェントの書き込みでは、`cli`が、`normalizeItemData`を適用したHTMLからデータを読み取って検証する（ブロックの書き込みは`assertItemsValid`、アイテムの更新は`importItemData`）。`local`のAgent Hubは、`update-item`をタブに送信する前に、ディスク上のHTMLに適用して同じ検証を実行する。
  - 検証の対象は、その操作で書き込むアイテムだけである。保存済みのHTMLと、HTMLソースの編集で入力した内容は検証しない。`cli`は標準アイテム（`blocks`）の定義だけを使うので、プロジェクト固有のアイテムには、どちらのフックも適用されない（`cli`はプロジェクトのアイテム定義を読み込めない）。呼び出しの詳細は各JSDocを参照する。
- ブロック操作の型`BlockOp`は`core`で定義する。`cli`の`blockOpSchema`は、その型に合うかを検証するだけである。
- Front Matterのパーサーは`core`で実装する。`file-io`、`local`、`cli`はこのパーサーを使い、js-yamlなどのYAMLライブラリを直接呼び出さない（YAMLの解釈が食い違うのを防ぐため）。JavaScriptのFront Matter（`---js`）は、読み込みでも書き出しでも実行せず、`JavaScriptFrontMatterError`をスローする（gray-matterはデフォルトで`eval`を実行する）。YAMLは1.2として解釈し、日付と日時は書かれた文字列のまま読み書きする。保存するときは、ディスク上のファイルのFront Matterを元に、変更していない値の引用符を維持する。
- ファイルシステム、設定、パスの解釈は`file-io`だけで行う。`local`、`cli`、`mcp-server`は同じ`resolveConfig()`と`resolvePathInput()`を使うので、ブラウザから編集してもAIエージェントから編集しても結果は同じになる。
- AIエージェント向けツールは、`cli`の`agentTools`だけで定義する。`mcp-server`と`local`のAgent Hubは、この配列を登録するだけである。
- `local`の仮想ファイルツリーの状態は、`createResolverStateStore()`だけで管理する。ルートは`AppContext`から状態を受け取り、独自の状態を持たない。

## 依存の向き

依存してよいのは、上の図に矢印がある組み合わせだけである。新しい依存を追加するときは、同じ変更で図も更新する（`package.json`と食い違うと、CIの`yarn verify:architecture-graph`が失敗する）。図に描くのは`dependencies`と`peerDependencies`だけである。`devDependencies`は描かないが、図と逆向きの依存（ビルド順が循環するもの）があると、同じスクリプトが失敗する。モノレポ内でも、ほかのパッケージには`package.json`の`exports`を通してのみアクセスする。

次の依存は、意図的に避けている。

- `core`は、React、UI、NodeのファイルI/Oに依存しない。どのCMSでも、どのUIでも使えるようにするためである。`core`から`cli`、`blocks`、`client`への依存も追加しない。
- Node側のコードは、`blocks`のメインのエントリーポイントだけをインポートする。対象は`file-io`、`cli`、`mcp-server`、`build`と、ユーザーの`burgereditor.config.js`である。`blocks/editor`や`client/ui`をインポートすると`react`が必要になり、Reactをインストールしていない環境では起動時にエラーになる。モノレポ内ではルートにReactがあるため、通常のテストでは再現しない。`blocks`のメインのエントリーポイントがReactに依存していないことは、ESLintの`no-restricted-imports`と`yarn verify:blocks-boundary`で検査する。Node側のパッケージが`blocks/editor`などをインポートしていないことは、ESLintでは検査していない。ビルド後の`yarn verify:packed-install`と、`cli`の`bin.spec.ts`で検出する。
- `local`のブラウザ側のコードは、`cli`を`@burger-editor/cli/block-op`からのみインポートする。メインのエントリーポイントは`node:fs`などを読み込むので、ブラウザ向けにビルドできなくなる。
- `runtime`と`legacy`は、どのパッケージにも依存しない。`runtime`は公開ページで単独で読み込まれるためである。

## 不変条件と制約

コードを読むだけでは理由が分かりにくい制約をまとめる。詳しい理由は、各項目に挙げたシンボルのJSDocを参照する。

- `local`のブラウザ向けバンドルには、`core`が2つ含まれる。`client`の`dist`にインライン化されたものと、直接インポートしたものである。`BurgerBlock`と`Item`のレジストリはモジュール単位の状態なので、一方で作成したブロックは、もう一方からは参照できない。ブラウザ側のコードで編集画面上のブロックを操作するときは、`core`の関数ではなく、エンジンのメソッド（`engine.getLiveBlocks()`と`engine.applyLiveBlockOp()`）を呼び出す。コマンドバスの`receiverId`の連番も、同じ理由で、読み込んだモジュールごとにしか一意にならない。
- 1つのdocumentに複数のエンジンを配置できる。document全体で固定のIDは使わず、エンジンごとのID（`engine.commandBus.receiverId`、ダイアログの`useId()`）を使う。一方、`<bge-wysiwyg-editor>`の`classList`、テキスト編集モードの設定、Google Mapsのscript、ブロックのクリップボード（`sessionStorage`）は、意図的にdocument単位で共有している。
- ブロック構造（コンテナ、グループ、アイテム）は入れ子にしない。公開ページのCSS（`blocks`の`general.css`）は子孫結合子を使うので、アイテムの中にブロック構造があると、外側のブロックのCSSが適用される。公開ページでは、`runtime`の`guardStructure()`が、起動後に追加された入れ子だけを削除する（もともとページにあった内容を含むものは残し、コンソールにエラーを出力する）。保存済みのHTMLの入れ子は削除しない。ソース編集とエージェントの書き込みでは、入れ子を検査しない。
- クリックイベントは使わない。`onClick`、`addEventListener('click')`、`click()`はESLintで禁止している。ボタンの動作はInvoker Commands（`command`と`commandfor`）で宣言する。`commandfor`には、エンジンを操作するコマンドならエンジンのコマンドバスを、表示だけを変更するコマンドならコンポーネント自身の要素を指定する。後者は`useCommand()`で受け取る。
- `engine`はpropsで渡さない。配下のコンポーネントは`useEngine()`で取得する。アイテムの`Editor`のpropsも`{ state, setState, item }`だけである。
- `createItem()`の戻り値は、スプレッド構文で展開できない。テスト用のゲッター（`_`）が例外をスローするためである。定義を組み合わせるときは、`createItem()`に渡す前の定義オブジェクトを使う。
- React Compilerは、オブジェクトのメソッドの短縮記法で書いたコンポーネントを、警告なしに対象から除外する。そのため、アイテムの`Editor`は`editor.tsx`に名前付きの関数として定義する。`eslint-disable-next-line react-hooks/exhaustive-deps`を書いた場合も、そのコンポーネント全体が対象外になる（`useMountEffect()`か`useEffectEvent`を使って避ける）。アイテムごとに期待するコンパイル状態は、CIの`yarn verify:react-compiler`で検査する。`BGE_NO_COMPILER=1`を指定すると、React Compilerを使わずにビルドとテストを実行できる。
- `readToken`はセキュリティ境界ではない。エージェントに、書き込みの前に必ずページを読み取らせるためのトークンで、ページのパスと内容のハッシュを含む。偽造は防がない。パスのセキュリティ境界は、documentRootの外を指すパスを拒否する`resolvePathInput()`である（`PathOutsideDocumentRootError`をスローする）。
- `local`が自分の保存を外部の変更と取り違えないように、次の条件を守る。ページの保存は、`file-io`の`writeFileAtomically()`で置き換える。`local`の書き込みと、ファイル監視（`fs-watcher.ts`）の判定は、`ResolverStateStore`の同じロックの中で行う。記録するハッシュと`readToken`は、ファイルを読み直さず、書き込んだ内容から作る。ページを書くエージェント向けツールは、書いたページの`readToken`を返す（返さないと、`local`は何も書いていないと判定する）。
- 公開ページでのカルーセルの動作は、`blocks`のCSSと、`runtime`が初期化するパターンで分担する。
  - 保存するHTMLの形式（ラッパーの`data-bge-*`属性と、`style`の`--per-view`）は、`blocks`の`carousel`（`template.html`、`style.css`、`definition.ts`）で定義する。`runtime`は、このHTMLを読み取って`CarouselProps`を作成し、カルーセルごとのパターンの`CarouselPatternSetup`に渡す。
  - `normalizeItemData`は、保存のたびにパターン名を必ず記録する（空なら設定の先頭のパターン名を使う）。登録済みのパターンの場合は、`useProps`にない設定をテンプレートの値に戻す。`blocks`のCSSが定義する矢印とドットのスタイルは、`data-bge-pattern="native"`のカルーセルだけに適用される。
  - `runtime`はどのパッケージにも依存しないので、`CarouselProps`、`CarouselPatternSetup`、`CarouselPatternConfig`は、`core`と`runtime`で同じ型を別々に宣言する。型同士は照合できない。代わりに`runtime`のテスト（`runtime/src/runtime.spec.ts`）で、実際のテンプレートで保存したHTMLから`runtime`が`CarouselProps`の全項目を読み取れることを、値で検査する。
  - `runtime`はパターンの実装を自分ではインポートせず、渡された関数だけを実行する。組み込みの`native`も、`@burger-editor/runtime/carousel/native`という別のエントリーポイントで公開する。
  - 同じ範囲を2つの`runtime`が管理しないように、documentに共有レジストリ（`Symbol.for()`のキー）を置く。別々のバンドルに含まれる`runtime`の間でも有効である（`runtime/src/registry.ts`）。
  - スライドの画像は`image`と同じ`<picture data-bge-list>`で、frozen-pattyでは入れ子のリスト（スライドごとの画像の配列）になる。
  - 同じ値を2か所に保存しない。表示枚数を保存するのは、`style`の`--per-view`だけである。エージェントの書き込みでは`toItemData`を実行しないため、2か所に保存すると食い違う。実行時の表示枚数は、`blocks`のCSSが、`--per-view`とプロジェクトのCSSで指定した上限`--bge-carousel-max-per-view`から計算し、`--bge-carousel-per-view`に設定する。表示枚数が必要なパターンは、この計算結果を読み取る（計算式も2か所に書かない）。
  - スライドの名前（キャプションまたは`alt`）と、リンクとポップアップの`alt`は必須である。この条件は、`toItemData`と、エージェントの書き込みで使う`validateItemData`の両方で検証する。保存済みのHTMLは検証しない。
  - `normalizeItemData`は、ポップアップとリンク先の設定から`node`、`command`、`target`を求めて上書きする。検証の対象は、上書きした後のデータである。値の求め方と理由は`blocks`の`image`の`wrapperOf`のJSDocを、Node側のDOMにない`button.command`を書き込む方法は`frozen-patty`の`specificProp`のコメントを参照する。
- `local`のすべてのルートに認証を適用する。`createApp()`は、`hostGuard`（DNSリバインディング対策）、`tokenLogin`、`requireAuth`（ループバックアドレス以外で待ち受けるときは認証を必須にする）の3つのミドルウェアを、この順に全ルートの前で実行する。`requireAuth`の対象外は、`/api/health`（機密情報を返さない）と、独自に認証する`/api/agent/*`と`/ws/*`だけである。この2つの配下にルートを追加するときは、そのルートに認証を実装する。`requireAuth`は、Agent Hubを無効にしても有効である。

## 変更の種類ごとの参照先

| 変更するもの                             | 読む順番                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 標準アイテム                             | `blocks/src/items/<name>/`の`definition.ts` → `editor.tsx` → `index.tsx` → `core`の`createItem()` → `client/ui`のコンポーネント。カタログは`blocks/src/catalogs/`にある。入力の規則（必須の項目、正規化する値）は`normalizeItemData`と`validateItemData`に書き、`toItemData`でも同じ関数を使う                                                                                                                                                                                                                                 |
| WYSIWYGの書式とツールバー                | スキル`.claude/skills/tiptap-extension/`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| エンジンの操作とボタン                   | `core`の`BGE_COMMAND` → `client`の`registerEngineCommands()` → ボタンを置くコンポーネント                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ダイアログや表示状態                     | `core`の`UIStateStore`（`engine.uiState`）→ `client`の`BurgerEditorRoot`                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| 設定項目（`Config`）                     | `core`の`Config` → `file-io`の`resolveConfig()` → `local`の`LocalKeys`（追加を忘れると、`local`側の型に含まれない。値は`/config.json`にそのまま含まれる。例外は`itemOptions`で、`local`の`toBrowserConfig()`に列挙したキーだけが含まれ、`carousel.patterns`からは`module`が除外される）→ `/config.json`。エージェントの書き込みには、`cli`の`toCoreConfig()`が設定を渡す（`CoreConfigSource`への追加を忘れると、エージェントの書き込みでは、その設定が警告なしに無視される）。実験的な項目は`Config.experimental`のJSDocに従う |
| AIエージェント向けツール                 | `cli/src/agent-tools/tools/` → `agentTools` → `readToken`の仕様（`read-token.ts`）。`mcp-server`と`local`には自動で登録される。Agent Hubの仕様は`local`のREADMEを、仕組みは`local/src/agent/`のJSDocを参照する                                                                                                                                                                                                                                                                                                                 |
| `local`のHTTPルート                      | `local`の`createApp()` → `AppContext` → `routes/`。テストには`app.request()`か`hono/testing`の`testClient`を使う                                                                                                                                                                                                                                                                                                                                                                                                               |
| 仮想ファイルツリー                       | `local/docs/virtual-tree.md` → `file-io`の`virtual-path-resolver.ts` → `local`の`createResolverStateStore()`                                                                                                                                                                                                                                                                                                                                                                                                                   |
| v3互換と移行                             | `legacy` → `migrator` → `mcp-server`のv3ツール                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| パッケージ間の依存                       | 該当する`package.json` → この文書の図 → `CLAUDE.md`の「依存関係の追加」                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| テストプロジェクト                       | `vitest.config.ts` → `scripts/vitest-project-groups.js`（登録しないと、設定の読み込みに失敗する）                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ブランチとリリース系列                   | `.github/release-lines.json`（系列の定義。ブランチ名を書いた各ファイルとの整合は`release-automation lines-check`で検査する）→ `CLAUDE.md`の「ブランチ構成」→ Renovateは`.github/renovate.json`、Release PR・公開・Nightlyは`.github/workflows/`（`release-pr.yml`、`publish.yml`、`nightly.yml`）。系列の移行はスキル`.claude/skills/major-rotation/`                                                                                                                                                                          |
| 公開ページでのカルーセルの動作           | `blocks/src/items/carousel/`の`template.html`（保存する属性）→ `definition.ts`の`normalizeItemData`と`patterns.ts`（パターン名の記録と、`useProps`にない設定をテンプレートの値に戻す処理）→ `style.css` → `runtime/src/runtime.ts`（管理する範囲の登録と初期化）→ `runtime/src/carousel/`（属性の読み取りとパターンの選択）。`style.css`のセレクタ・変数・詳細度を変更したら、`css/docs/carousel.md`も更新する。見た目と操作は、Storybookの`Public/Carousel`で確認する                                                         |
| 公開ページの`runtime`のビルド（`build`） | `build/src/generate.ts`（設定からコードを生成する。組み込みのパターンのモジュールの一覧がある）→ `build/src/vite.ts`と`build/src/esbuild.ts`（仮想モジュール`virtual:burger-editor/runtime`と、モジュールの解決）。設定は`file-io`の`resolveConfig()`で読み込み、`build`で独自に解釈しない。組み込みのパターンを追加したら、`blocks`の`BUILT_IN_CAROUSEL_PATTERNS`、`runtime`の`exports`、`build`の一覧をすべて更新する（食い違いは`build/src/generate.spec.ts`で検出する）                                                    |

## テスト

- テストにはVitestを使う。プロジェクトごとの実行環境（Node、jsdom、PlaywrightのChromium）と対象は`vitest.config.ts`を参照する。ブラウザで実行するのは、iframeの`contentWindow`のように、実際のブラウザのAPIが必要なテストだけにする。
- 見た目のリグレッションは、`client`の`*.vr.spec.ts`（`vr`プロジェクト）がスクリーンショットで検出する。CIとピクセル単位で一致させるため、Dockerコンテナの中で実行する。
- 公開するパッケージが正しいことは、ビルド後に検査する。`verify:blocks-boundary`は、メインのエントリーポイントにReactが含まれないことを検査する。`verify:packed-install`は、`yarn pack`で作成したtarballをReactのない環境にインストールし、`cli`、`bge`、`bge-mcp-server`を起動する。`build`はViteとesbuildのない環境で読み込む。ほかに、ビルドせずに実行できる`verify:react-compiler`と`verify:architecture-graph`がある。
