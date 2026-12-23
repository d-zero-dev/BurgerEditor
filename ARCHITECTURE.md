# BurgerEditor v4 アーキテクチャ索引

この文書は**索引**であり、実装の解説ではない。目的は「どこを、どの順で読めばよいか」を絞り込むことにある。実装詳細の正は各ソースの JSDoc、パッケージの使い方の正は各パッケージの README。コードはファイルへのリンクではなく**シンボル名**で示すので、エディタのシンボル検索や`git grep`で辿ること。

この文書と実装が矛盾していたら、実装詳細の矛盾は実装を正としてこの文書を直す。依存の向きや不変条件との矛盾は、実装が設計違反をしていないかを先に調べる。

## 全体地図

BurgerEditor は CMS に埋め込む HTML ブロックエディタ。UI を持たない headless な`core`を中心に、ブラウザ側（React UI・TipTap の Web Components）と Node.js 側（ファイル I/O・CLI・ローカル CMS・MCP サーバー）が分かれている。

```mermaid
graph TD
    %% A --> B は「A が B に依存する」（dependencies / peerDependencies）。
    %% 正は各 package.json。yarn verify:architecture-graph が CI で突き合わせる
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

| パッケージ       | 実行環境      | 何があるか                                                                                                                     |
| ---------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `utils`          | 共通          | 日付・Markdown 変換などの汎用関数                                                                                              |
| `frozen-patty`   | 共通          | `data-*`属性で HTML とデータを相互変換する（テンプレートエンジンなし）                                                         |
| `core`           | ブラウザ/Node | エディタエンジン`BurgerEditorEngine`、ブロック・アイテムのモデル、UI 状態ストア、コマンドバス                                  |
| `custom-element` | ブラウザ      | TipTap による`<bge-wysiwyg>` / `<bge-wysiwyg-editor>`                                                                          |
| `client`         | ブラウザ      | `core`の UI を React で実装したもの。`client/ui`でアイテムエディタ用の部品を公開                                               |
| `blocks`         | ブラウザ/Node | 標準アイテムとカタログ。ルートエントリ（Node でも読める）と`blocks/editor`（ブラウザ専用）の 2 つの入口                        |
| `migrator`       | ブラウザ/Node | v3 のコンテンツを v4 へ移行する                                                                                                |
| `legacy`         | 共通          | v3 互換のための定義                                                                                                            |
| `inspector`      | Node          | 保存済み HTML の検査・CSS 変数の検索                                                                                           |
| `file-io`        | Node          | 設定ファイルの解決、ページの読み書き、仮想パスの解決、Node で`core`を動かすための DOM                                          |
| `cli`            | Node          | AI エージェント向けの JSON 出力 CLI と、エージェント向けツールの定義                                                           |
| `local`          | Node+ブラウザ | ローカルファイルを編集する CMS（`bge`コマンド）と、ブラウザへ編集を届ける Agent Hub                                            |
| `mcp-server`     | Node          | MCP サーバー（`bge-mcp-server`）。v3 互換ツールと`cli`のエージェント向けツールを登録する                                       |
| `css`            | 配布物        | `blocks`の CSS をまとめて配布する                                                                                              |
| `runtime`        | ブラウザ      | 公開ページ側で動くランタイム（画像モーダル・カルーセル・アイテムに入ったブロック構造の除去）。他のどのパッケージにも依存しない |
| `build`          | Node          | 設定から公開ページの runtime の初期化コードを生成する Vite・esbuild のプラグイン                                               |
| `storybook`      | 開発用        | 管理画面 UI と公開ページ表示のカタログ（private。他のパッケージから依存されない末端）                                          |

## 境界と所有権

1 つの概念を持つのは 1 か所だけ。他のパッケージはそれを使うだけで、同じものを自前で持たない。

- **エンジンと UI の接点は`core`が定義し、`client`が実装する。**
  - `core`は UI フレームワークを知らない。UI に求めるのは`BurgerEditorView`（編集エリアごとのホストを作る`createAreaHost()`）だけ。`core`は返された`containerElement`の中身しか触らない。
  - 「どのダイアログが開いているか」「処理中か」「ソース編集中か」は`engine.uiState`（`UIStateStore`）が持つ。UI はそれを購読して描画するだけで、`core`から UI を命令的に呼ぶ経路はない。
  - React 実装は`client`の`createReactView()`。`engine.viewArea`配下の React root は 1 つで、編集エリアやダイアログはそこから portal で描く。例外は`attachDraftSwitcher()`で、ホスト側の好きな位置に置けるよう独立した root を持つ。
- **エンジンを動かすのはコマンドだけ。** 語彙は`core`（`BGE_COMMAND`）、ディスパッチ表は`client`の`registerEngineCommands()`。ボタンは`command`/`commandfor`属性でコマンドバスを指す。
- **アイテムの契約は`core`の`createItem()`。** 定義（テンプレート・`toEditorState`/`toItemData`）は React に依存せず、編集 UI の`Editor`だけが React に依存する。`blocks`はこの 2 つを別ファイルに分けて、ルートエントリから React を外している。`toItemData`は throw して確定を拒める（ダイアログは開いたまま理由を表示する）。この検査は編集画面の経路だけが持つので、経路によらない決まりは、次の 2 つのフックに書く。
  - **`normalizeItemData`: 保存する値をそろえる。** データを HTML にする書き込みは、HTML にする直前にこの関数を通る（`Item.import`と`cli`のエージェント書き込みは`core`の`importItemHtml`、`render()`）。生の HTML を受け取る書き込みは、`cli`の`applyBlockOpToHtml`（ディスク）と`normalizeBlockOp`（ブラウザ中継）がアイテムを読み戻してかける。例外: v3 互換の`migrator`の`createBlock`は通らない（v3 のテンプレートは`<source>`を作らない）。
  - **`validateItemData`: 保存してはいけない状態を拒む。** 理由文の配列を返し、`normalizeItemData`の後にかかる。`toItemData`が拒む理由も同じ関数から導き、理由を 2 か所に書かない。エージェントの書き込みは、`cli`の`assertItemsValid`（`renderBlockHtml`・`normalizeBlockHtml`・`importItemData`が呼ぶ）が、`normalizeItemData`の後の HTML を読み戻して検査する。`local`の Agent Hub は、`update-item`をタブへ送る前に、ディスクの HTML に当てて同じ検査を通す。
  - 検査の範囲: その操作が書いたアイテムだけ。保存済みの HTML とソース編集は検査しない。`cli`は標準のアイテム（`blocks`）の定義だけを使うので、プロジェクト固有のアイテムは、どちらのフックも通らない（`cli`はプロジェクトのアイテム定義を読めない）。配線は各 JSDoc が正。
- **`BlockOp`（ブロック操作）の型は`core`が持つ。** `cli`の`blockOpSchema`はそれを検証するだけ。
- **Front Matter のパーサは`core`が持つ。** `file-io`・`local`・`cli`はそれを使い、js-yaml などの YAML の処理系を直接呼ばない（YAML の解釈が分かれるため）。JavaScript の Front Matter（`---js`）は、読み込みでも書き出しでも実行せず、`JavaScriptFrontMatterError`を投げる（gray-matter は既定で`eval`する）。YAML は 1.2 として読み、日付と日時は書かれた文字列のまま読み書きする。保存では、ディスク上のファイルの Front Matter を元として、触っていない値の引用符を保つ。
- **ファイルシステム・設定・パスの解釈は`file-io`だけが持つ。** `local`/`cli`/`mcp-server`が同じ`resolveConfig()`と`resolvePathInput()`を通るので、ブラウザから編集しても AI エージェントから編集しても結果が同じになる。
- **AI エージェント向けツールの定義は`cli`の`agentTools`だけが持つ。** `mcp-server`と`local`の Agent Hub は、この配列を登録するだけ。
- **`local`の仮想ファイルツリーの状態は`createResolverStateStore()`だけが持つ。** ルートは`AppContext`経由で受け取り、自前で状態を持たない。

## 依存の向き

依存してよいのは上の図の矢印だけ。新しい矢印を足すときは、図も同じ変更で直す（`yarn verify:architecture-graph`が package.json との食い違いを CI で落とす）。図は`dependencies`/`peerDependencies`だけを描く。`devDependencies`は図に描かないが、図の向きを逆流させるもの（ビルド順が循環するもの）は同じスクリプトが落とす。モノレポ内でも、他のパッケージへは`package.json`の`exports`経由でしかアクセスしない。

次の依存は「無いこと」に意味がある。

- **`core`は React・UI・Node のファイル I/O に依存しない。** どの CMS・どの UI でも使えるようにするため。`core`から`cli`/`blocks`/`client`への矢印も作らない。
- **Node 側のコードは`blocks`のルートエントリだけを import する。** `file-io`/`cli`/`mcp-server`/`build`とユーザーの`burgereditor.config.js`が対象。`blocks/editor`や`client/ui`を読むと`react`が必要になり、React を入れていない環境で起動時に落ちる。モノレポ内ではルートに React があるため、普通のテストでは再現しない。`blocks`側は、ルートエントリが React に届かないことを ESLint の`no-restricted-imports`と`yarn verify:blocks-boundary`で守っている。Node 側のパッケージが`blocks/editor`などを import していないかは ESLint では検査しておらず、build 後の`yarn verify:packed-install`と`cli`の`bin.spec.ts`で検出する。
- **`local`のブラウザ側コードは`cli`を`@burger-editor/cli/block-op`からしか import しない。** メインエントリは`node:fs`などを引き込み、ブラウザ向けのビルドを壊す。
- **`runtime`と`legacy`はどのパッケージにも依存しない。** `runtime`は公開ページで単独で読み込まれるため。

## 不変条件と負の知識

コードを読んでも「なぜそう書いてはいけないか」がわかりにくい制約。詳しい理由は、挙げたシンボルの JSDoc にある。

- **`local`のブラウザバンドルには`core`が 2 つ入っている。** `client`の dist に inline されたものと、直接 import されたもの。`BurgerBlock`/`Item`の登録表はモジュール単位の状態なので、片方からもう片方のブロックは見えない。ブラウザ側コードは稼働中のブロックに対して、`core`の関数ではなくエンジンのメソッド（`engine.getLiveBlocks()`/`engine.applyLiveBlockOp()`）を呼ぶ。コマンドバスの`receiverId`の連番も、同じ理由でモジュールのコピーごとにしか一意でない。
- **1 つの document に複数のエンジンを置ける。** document 全体で固定の ID は使わず、エンジンごとの ID（`engine.commandBus.receiverId`、ダイアログの`useId()`）を使う。逆に、`<bge-wysiwyg-editor>`の`classList`・テキスト編集モードの設定・Google Maps の script・ブロックのクリップボード（`sessionStorage`）は、意図して document 単位で共有している。
- **ブロック構造（コンテナ・グループ・アイテム）は入れ子にならない。** 公開ページの CSS（`blocks`の`general.css`）は子孫結合子で選ぶので、アイテムの中のブロック構造には外側のブロックの CSS が当たる。公開ページでは`runtime`の`guardStructure()`が、後から入った新しいものだけを取り除く（ページにあった内容を含むものは残して知らせる）。保存済みの HTML の入れ子は残り、ソース編集とエージェントの書き込みは入れ子を検査しない。
- **クリックイベントは使わない。** `onClick`・`addEventListener('click')`・`click()`は ESLint で禁止している。ボタンの動作は Invoker Commands（`command`/`commandfor`）で宣言する。エンジンを動かすコマンドはエンジンのコマンドバスを、表示だけを変えるコマンドはコンポーネント自身を指し、`useCommand()`で受け取る。
- **`engine`は props で渡さない。** 配下のコンポーネントは`useEngine()`で読む。アイテムの`Editor`の props も`{ state, setState, item }`だけ。
- **`createItem()`の戻り値はスプレッドできない。** テスト用の getter（`_`）が throw する。合成するときは、`createItem()`に通す前の素の定義オブジェクトを使う。
- **React Compiler は、オブジェクトのメソッド省略記法で書いたコンポーネントを黙って対象から外す。** アイテムの`Editor`は`editor.tsx`に名前付きの関数として定義する。`eslint-disable-next-line react-hooks/exhaustive-deps`を書くと、そのコンポーネント全体が対象外になる（`useMountEffect()`や`useEffectEvent`で避ける）。`yarn verify:react-compiler`が、アイテムごとに期待するコンパイル状態を CI で検査している。`BGE_NO_COMPILER=1`を付けるとコンパイラなしでビルド・テストできる。
- **`readToken`はセキュリティ境界ではない。** 「読んでから書く」という手順を強制するための、内容のハッシュに結び付いたトークンで、偽造は防がない。パスのセキュリティ境界は`resolvePathInput()`の documentRoot 封じ込め（`PathOutsideDocumentRootError`）。
- **公開ページでの carousel の動作は、blocks の CSS と、runtime が初期化するパターンで分担する。** 保存 HTML の形（ラッパーの`data-bge-*`属性と`style`の`--per-view`）の取り決めは blocks の`carousel`（`template.html`・`style.css`・`definition.ts`）が持ち、runtime はそれを読んで`CarouselProps`にし、カルーセルごとのパターンの`CarouselPatternSetup`に渡す。パターン名は保存のたびに`normalizeItemData`が必ず記録し（空なら設定の先頭）、登録済みのパターンの`useProps`に無い設定をテンプレートの値に戻す。blocks の CSS の矢印とドットは`data-bge-pattern="native"`のカルーセルにだけ当たる。runtime はどのパッケージにも依存しないので、`CarouselProps`・`CarouselPatternSetup`・`CarouselPatternConfig`は`core`と runtime が同じ形を別々に宣言する。型は照合できないので、本物のテンプレートで保存した HTML から runtime が`CarouselProps`の全項目を読み戻せることを、runtime のテストが値で検査する（`runtime/src/runtime.spec.ts`）。runtime はパターンの実装を自分で import せず、渡された関数だけを実行する（組み込みの`native`も`@burger-editor/runtime/carousel/native`という別のエントリー）。同じ範囲を 2 つの runtime が管理しないことは、document に置く共有レジストリ（`Symbol.for()`のキー）が、別々のバンドルの runtime の間でも保証する（`runtime/src/registry.ts`）。スライドの画像は image と同じ`<picture data-bge-list>`で、frozen-patty の入れ子のリスト（スライドごとの画像の配列）になる。値を 2 か所に持たない（表示枚数は`style`の`--per-view`だけ）。エージェント経由の保存は`toItemData`を通らないため、2 か所に持つと食い違う。実行時の表示枚数は、blocks の CSS が`--per-view`とサイトの CSS の上限`--bge-carousel-max-per-view`から`--bge-carousel-per-view`に計算し、表示枚数が要るパターンはその結果を読む（計算式も 2 か所に持たない）。スライドの名前（キャプションか alt）とリンク・ポップアップの alt が必須という検査は、`toItemData`と、エージェント経由の保存（`validateItemData`）の両方がかける。保存済みの HTML は検査されない。`normalizeItemData`が`node`・`command`・`target`をポップアップとリンク先から導き直し、検査はこの後の形を見る（導き方と理由は blocks の`image`の`wrapperOf`の JSDoc、Node 側の DOM に無い`button.command`を書けるようにする frozen-patty の`specificProp`のコメントが正）。
- **`local`のルートは、すべて認証の内側に置く。** `createApp()`は全ルートの前に`hostGuard`（DNS rebinding 対策）→ `tokenLogin` → `requireAuth`（ループバック以外で待ち受けるときは認証必須）を掛ける。このゲートを素通りするのは`/api/health`（何も公開しない）と、自前で認証する`/api/agent/*`・`/ws/*`だけ。この 2 つの配下にルートを足すときは自分で認証する。ゲートの認証は Agent Hub を無効にしても有効なまま。

## 変更の種類ごとの読み方

| 変えたいもの                         | 読む順番                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 標準アイテム（ブロックの部品）       | `blocks/src/items/<name>/`の`definition.ts` → `editor.tsx` → `index.tsx` → `core`の`createItem()` → 使う部品の`client/ui`。カタログは`blocks/src/catalogs/`。入力の決まり（必須・そろえる値）は`normalizeItemData`/`validateItemData`に書き、`toItemData`から同じ関数を使う                                                                                                                                                               |
| WYSIWYG の書式・ツールバー           | Skill `.claude/skills/tiptap-extension/`                                                                                                                                                                                                                                                                                                                                                                                                  |
| エンジンの操作・ボタン               | `core`の`BGE_COMMAND` → `client`の`registerEngineCommands()` → ボタンを置くコンポーネント                                                                                                                                                                                                                                                                                                                                                 |
| ダイアログや表示状態                 | `core`の`UIStateStore`（`engine.uiState`）→ `client`の`BurgerEditorRoot`                                                                                                                                                                                                                                                                                                                                                                  |
| 設定項目（`Config`）                 | `core`の`Config` → `file-io`の`resolveConfig()` → `local`の`LocalKeys`（足し忘れると`local`側の型に出ない。値は`/config.json`にそのまま届く。例外は`itemOptions.carousel.patterns`で、`local`の`toBrowserConfig()`が`module`を落とす）→ `/config.json`。エージェント経由の保存には`cli`の`toCoreConfig()`が渡す（`CoreConfigSource`に足し忘れると、エージェントの保存で黙って落ちる）。試験的な項目は`Config.experimental`の JSDoc に従う |
| AI エージェント向けツール            | `cli/src/agent-tools/tools/` → `agentTools` → `readToken`の契約（`read-token.ts`）。`mcp-server`と`local`は自動で拾う。Agent Hub の契約は`local`の README、仕組みは`local/src/agent/`の JSDoc                                                                                                                                                                                                                                             |
| `local`の HTTP ルート                | `local`の`createApp()` → `AppContext` → `routes/`。テストは`app.request()`か`hono/testing`の`testClient`                                                                                                                                                                                                                                                                                                                                  |
| 仮想ファイルツリー                   | `local/docs/virtual-tree.md` → `file-io`の`virtual-path-resolver.ts` → `local`の`createResolverStateStore()`                                                                                                                                                                                                                                                                                                                              |
| v3 互換・移行                        | `legacy` → `migrator` → `mcp-server`の v3 ツール                                                                                                                                                                                                                                                                                                                                                                                          |
| パッケージ間の依存                   | 該当する`package.json` → この文書の図 → `CLAUDE.md`の「依存関係の追加」                                                                                                                                                                                                                                                                                                                                                                   |
| テストプロジェクト                   | `vitest.config.ts` → `scripts/vitest-project-groups.js`（登録しないと設定の読み込みで失敗する）                                                                                                                                                                                                                                                                                                                                           |
| ブランチ・リリースライン             | `.github/release-lines.json`（ラインの定義。ブランチ名を書く各ファイルとの整合は`release-automation lines-check`が検査）→ `CLAUDE.md`の「ブランチ構成」→ Renovate は`.github/renovate.json`、Release PR・公開・Nightly は`.github/workflows/`（`release-pr.yml`・`publish.yml`・`nightly.yml`）。ラインの入れ替えは Skill `.claude/skills/major-rotation/`                                                                                |
| 公開ページの動作（carousel）         | `blocks/src/items/carousel/`の`template.html`（保存する属性）→ `definition.ts`の`normalizeItemData`と`patterns.ts`（パターン名の記録と`useProps`による戻し）→ `style.css` → `runtime/src/runtime.ts`（所有権と初期化）→ `runtime/src/carousel/`（属性の読み取りとパターンの選択）。`style.css`のセレクタ・変数・詳細度を変えたら`css/docs/carousel.md`も直す。見た目と操作は Storybook の`Public/Carousel`で確かめる                      |
| 公開ページの runtime の構成（build） | `build/src/generate.ts`（設定からコードを生成。組み込みのパターンのモジュールの表）→ `build/src/vite.ts`・`build/src/esbuild.ts`（仮想モジュール`virtual:burger-editor/runtime`と、モジュールの解決）。設定は`file-io`の`resolveConfig()`で読み、ビルドで独自に解釈しない。組み込みのパターンを足したら、`blocks`の`BUILT_IN_CAROUSEL_PATTERNS`・runtime の`exports`・build の表をそろえる（`build/src/generate.spec.ts`が検査する）      |

## テスト

- テストは Vitest。プロジェクトごとの実行環境（Node/jsdom/Playwright の Chromium）と対象は`vitest.config.ts`が正。iframe の`contentWindow`のように実ブラウザの API が要るものだけをブラウザで動かす。
- 見た目の回帰は`client`の`*.vr.spec.ts`（`vr`プロジェクト）がスクリーンショットで検出する。CI と画素単位で一致させるため、Docker の中で実行する。
- 公開物としての正しさは、ビルド後の検査が守る。`verify:blocks-boundary`（ルートエントリに React が混ざらない）、`verify:packed-install`（`yarn pack`した tarball を React なしの環境に入れて`cli`/`bge`/`bge-mcp-server`を起動し、`build`を vite・esbuild なしで読み込む）、`verify:react-compiler`、`verify:architecture-graph`。
