# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 概要

BurgerEditor v4は、CMSに埋め込むHTMLブロックエディタである。Lerna + Yarn Workspacesのモノレポ（`packages/@burger-editor/*`）で、ヘッドレスな`core`とReactのUIを分離している。TipTapのWeb Components、ローカルCMS、CLI、MCPサーバー、v3互換レイヤーも同じリポジトリに含まれる。

## 最初に読む文書

コードを読む前に[ARCHITECTURE.md](./ARCHITECTURE.md)を読む。全体像、境界と責務、依存の向き、不変条件と制約、変更の種類ごとの参照先をまとめている。実装の詳細は各ソースのJSDocを、パッケージの使い方は各パッケージのREADMEを参照する。

特定のパッケージだけに関係する規約は`.claude/rules/`にあり、該当するファイルを読み取るか編集すると自動的に読み込まれる。

## プロジェクト構成

作業を開始する前に次のファイルを読み、プロジェクトの状態を把握する。

- `package.json`：scripts、`volta`（NodeとYarnのバージョン）、`packageManager`
- `lerna.json`：バージョンの管理方式（fixed）と対象のパッケージ
- `tsconfig.json`：TypeScriptの設定
- `vitest.config.ts`：テストプロジェクトの定義
- `.yarnrc.yml`：Yarnの設定（後述のサプライチェーン対策を含む）

## ブランチ構成

| 系列 | ブランチ | 役割          | 受け付ける変更                                                                                     | Renovateによる更新                                                                                                                                                 |
| ---- | -------- | ------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `v4` | `dev`    | `prerelease`  | 新機能、修正、依存関係の更新。リリースはRelease PR（`dev`から`main`）で行う                        | すべて。承認とCIの成功の後に、自動でマージする。マイナーとパッチの更新はApprove Appが承認し、メジャーバージョンの更新（`manual-review`ラベルが付く）は人が承認する |
| `v3` | `v3`     | `maintenance` | 脆弱性の修正と不具合の修正。v4の正式版の公開後は脆弱性の修正だけになり、公開日から12か月で終了する | 脆弱性の修正とlock file maintenanceだけ                                                                                                                            |

系列（メジャーバージョンごとのリリースの系統）は`.github/release-lines.json`で定義する。ブランチ名を書いたファイル（`.github/renovate.json`、ワークフロー、`SECURITY.md`）が定義と食い違うと、`release-automation lines-check`（`test.yml`の`lines-check`）が失敗する。`.husky/pre-commit`が`release-automation guard`を実行していないときも失敗する。上の表は検査されないので、目視で確認する。系列を移行する手順は`major-rotation`スキルにある。

`.husky/pre-commit`の`release-automation guard`は、直接のコミットを禁止するブランチを`.github/release-lines.json`から判定し、そのブランチへのコミットを拒否する。

### `main`とリリース

- `main`はv4のリリース用のブランチで、自動で作成されるRelease PR（`dev`から`main`）のマージだけを受け付ける。マージされると`publish.yml`がパッケージを公開し、`main`を`dev`に反映する（`npm-publish`スキル）。通常の変更は`main`にマージしない。`main`に直接pushしても公開されない
- 利用者に影響する変更が3日たっても公開されていないと、`release-pr.yml`が系列ごとにRelease PRを作成する。手動で起動すると、3日を待たずに作成できる
- `nightly.yml`は、各系列のFull CIを毎日起動し、依存関係の脆弱性を監査する。Full CIが失敗すると、`release-blocker`のIssueが作成され、その系列の新しいRelease PRの作成が停止する。監査で見つかった脆弱性は別のIssueに記録され、Release PRの作成は停止しない

### `dev`へのマージ

- `dev`へのマージはマージキューで行う。必須のチェックは、`test.yml`の`ci-ok`と`lines-check`である。`ci-ok`は、`checks`（`checks.yml`の`test`と`test-no-compiler`）と`commit-check`の結果を集約する。ジョブを追加したら、`ci-ok`の`needs`にも追加する
- PRを作成したらCIの完了を待つ。マージはマージキューが実行する
- マージには、最後にpushした人以外の承認が1つ必要である。承認の後にpushすると、その承認は取り消される。管理者は承認を免除されるが、承認なしでマージしてよいのは、自分が作成したPRだけである（GitHubの設定では、自分のPRだけに限定できない）
- 承認されたPRは、必須のチェックが成功すると、自動でキューに追加される（人が作成したPRは`approval.yml`と`auto-merge.yml`、RenovateのPRはRenovateの自動マージによる）。承認されてもまだマージしないPRは、ドラフトにしておく
- Release PRと、人が作成したPRのうち`.github/workflows/`のファイルを変更するものは、承認されても自動ではマージされないので、手動でマージする。Release PRは、メンテナーが内容を確認してマージするためである（`npm-publish`スキル）。ワークフローのファイルを変更するPRは、`auto-merge.yml`が使うトークンに、ワークフローを変更する権限がないためである
- `test.yml`は、`dev`へのpushでは実行されない。マージキューが、マージ後の状態に対して`merge_group`で実行するためである。管理者がルールをバイパスして`dev`に直接pushすると、CIは実行されない
- 公開前（Release PR）と毎晩（Nightly）の検査には`full-ci.yml`を使う。検査の内容は`test.yml`と同じ`checks.yml`である
- lintの結果を変える依存関係の更新は、自動ではマージされず、CIが失敗したままになる。`@d-zero/*`の設定、eslint、stylelint、prettier、textlintの更新や、lock file maintenanceによって整形の結果が変わると、lintの後に差分がないことを確認する`checks.yml`の検査が失敗する。Renovateでは修正できないので、`yarn build`の後に`yarn lint`を実行し、書き換えられたファイルをそのPRに追加する
- Renovateのブランチ名は、対象のブランチごとに`renovate/dev-*`と`renovate/v3-*`になる

### `v3`への変更

`v3`から作成したトピックブランチで変更し、baseを`v3`にしてPRを作成する。`v3`は別のコードベースなので、`dev`をマージしない。承認と自動マージのルールは`dev`と同じだが、マージキューがないので、承認されたPRは、必須のチェックが成功するとそのままマージされる。リリースは`v3`向けのRelease PRで行い、`v3`のワークフローが正式版だけを公開する。手順は`npm-publish`スキルの「v3のリリース」に従う。

### dist-tag

公開後にCIで`npm dist-tag`を実行しない。実行するには、npmjs.comのTrusted Publisherの画面で「Allow npm dist-tag」をパッケージごとに設定する必要がある（npm 11と12の`npm trust`には、対応するオプションがない）。この設定をしない代わりに、公開時に`lerna publish --dist-tag`でdist-tagを付ける。

- 付けるdist-tagは、`.github/release-lines.json`の系列ごとの`distTag`で決まる（v4の`dev`は`latest`、v3は`v3-legacy`。v4の正式版の公開後は、両方の系列から`distTag`を外す）。v4のalphaを公開したときも`latest`が更新されるので、READMEとスキルに書くコマンドにはバージョンを付けない
- `alpha`のdist-tagは、どのパッケージにもない。`distTag`を設定している間は、公開しても付かない
- dist-tagの詳細は、`npm-publish`スキルの「このリポジトリに固有のこと」にある

### リポジトリ外の設定

次の設定は、リポジトリのコードを読んでも分からない。復旧するときと、公開するパッケージを追加するときに確認する。

- GitHub：`dev`・`main`・`v3`とタグのruleset（`dev`はマージキューを使う。マージ方式はマージコミット、必須のチェックは`ci-ok`と`lines-check`）、承認のruleset `approvals`（`dev`と`v3`へのPRに承認を1つ求める。管理者は承認だけを免除される）、Environment（`release-pr`・`release`・`renovate-approve`）、GitHub App（Release・Publish・Approve）
- GitHubのPrivate vulnerability reporting（`SECURITY.md`に書いた報告先）
- npmjs.comのTrusted Publisher（`publish.yml`からの公開を許可する、パッケージごとの設定）
  - `npm trust github <package> --file publish.yml --repository d-zero-dev/BurgerEditor --environment release --allow-publish`で設定する。`--environment`には、`publish.yml`の公開ジョブのEnvironmentを指定する。省略すると、ほかのEnvironmentからの公開も許可される
  - 公開するパッケージを追加したら、そのパッケージにも設定する。npmレジストリに一度も公開されていないパッケージには設定できないので、最初の公開だけは手動で行い、その後に設定する。手順は`d-zero-dev/repos-manager`の`npm-oidc-trusted-publishing-setup.md`にある

## コマンド

```sh
yarn start                               # ローカルCMSのサーバーを起動
yarn build                               # 全パッケージをビルド（lerna run build）
yarn dev                                 # 全パッケージの変更を監視してビルド（並列）
yarn clean                               # ビルド成果物を削除
yarn test                                # テストをDockerで実行（--projectで対象を指定）
yarn test:unit                           # 同じテストをホストで実行（VRの結果はCIと一致しない）
yarn test:vr:docker                      # VRだけをDockerで実行
yarn test:vr:docker:update               # VRのベースラインを更新
BGE_NO_COMPILER=1 yarn test:no-compiler  # React Compilerを無効にしてclient・blocks・blocks-editorをテスト
yarn verify:*                            # CIと同じ検査（architecture-graph・react-compiler・blocks-boundary・packed-install。後の2つはビルド後に実行）
yarn lint                                # eslint・stylelint・markuplint・prettier・textlint・cspell・renovate（renovate.jsonの検証）
yarn commit                              # Commitizen（cz）でコミット
```

### コマンドの制約

- yarnだけを使う。npm、pnpm、bun、denoでコマンドを実行しない
- `yarn build`と`yarn lint`は、時間がかかってもリポジトリ全体で実行する。`tsc`、`eslint`、`prettier`、`stylelint`を単独で実行したり、ファイルを指定して実行したりしない（`npx eslint <file>`など）
- `yarn lint`は、必ず`yarn build`の後に実行する（CIもこの順に実行する）。型を使うESLintのルールは、ビルド成果物（`dist/`）から型情報を取得する。ビルド前に実行すると誤って判定され、`--fix`によって、無関係なファイルの型アサーション（`as`と`!`）や理由を書いた`eslint-disable`が削除される
- `yarn lint`が書き換えたファイルは、自分の変更と無関係でもコミットに含める（自分の変更とは別のコミットに分ける）。`yarn lint`は`--fix`と`--write`で自動修正するので、CIはlintの後に作業ツリーに差分がないことを検査する（`checks.yml`）
- `CHANGELOG.md`（`lerna version`が書き込む）と`.github/renovate.json`（最初の正式版で`release-automation`が`JSON.stringify`で書き込む）は、整形してもリリースのコミットで元に戻るので、`.prettierignore`でprettierの対象から除外している。`CHANGELOG.md`は、`.textlintignore`でtextlintの対象からも除外している
- `lint:renovate`は、`package.json`のとおり`RENOVATE_X_IGNORE_RE2=true`を付けて実行する。`.yarnrc.yml`の`enableScripts: false`によって、`renovate`が使うRE2（ネイティブの正規表現エンジン）がビルドされず、付けないと毎回スタックトレース付きの警告が出力される。検証には標準の正規表現を使うので、RE2だけにある制約の違反は検出できない。ネイティブモジュールのビルドを許可するか、`renovate`の使用をやめたら、この環境変数を外す
- ローカルでは、変更に関連するVitestプロジェクトだけを`yarn test --project <name>`で実行する（プロジェクト名は`vitest.config.ts`の`name`）。全プロジェクトのテストはCIで実行する。詳細は「テスト」の節を参照する
- パッケージのディレクトリに`cd`しない。常にリポジトリのルートで実行し、パッケージを指定するときは`yarn workspace <package-name> <command>`を使う
- 1回のBash呼び出しで、1つのコマンドだけを実行する。`&&`、`;`、改行でコマンドを連結しない。連結すると`settings.json`の`permissions`のパターンに一致せず、毎回ユーザーの承認が必要になる
- `main`、`dev`、`v3`で作業もコミットもしない。作業を開始する前に`git branch --show-current`で現在のブランチを確認し、この3つのいずれかであれば、`git switch -c <topic>`でトピックブランチを作成してから作業する
- git worktreeでビルドするときは、`NX_WORKSPACE_ROOT_PATH=<worktreeの絶対パス> yarn build`のように、ルートを必ず指定する。リポジトリの中に作成したworktree（`.claude/worktrees/*`など）で`yarn build`だけを実行すると、Nxが、メインのチェックアウトをワークスペースのルートと判定する。その結果、**ビルドは成功と表示されるのに、成果物はメイン側に書き込まれる**（worktreeの`dist/`は生成されない）

## テスト

`yarn test`は、`scripts/docker-yarn.sh`を通して、linux/amd64のDockerコンテナの中でテストを実行する。VR（Visual Regression）のスクリーンショットを、CIとピクセル単位で一致させるためである。初回はイメージをビルドする（Appleシリコンでは時間がかかる）。イメージのNodeのバージョンは、`package.json`の`volta.node`に連動する。

- ローカルでは、関連するプロジェクトだけをテストする。変更したパッケージのテストを含むプロジェクトを`yarn test --project <name>`（複数指定できる）で実行する。変更したパッケージに依存するパッケージがあれば、そのプロジェクトも含める。引数なしの`yarn test`（全プロジェクト）はCIで実行する（`checks.yml`。Release PRとNightlyのFull CIも同じ）
- VRを含まないプロジェクトを短時間でテストするときは、ホストで実行する`yarn test:unit --project <name>`を使う
- UIコンポーネントを追加または変更したら、同じ変更で`storybook`パッケージのストーリーも追加または修正する（1つのストーリーに1つの状態）。ストーリーはテストではないので、振る舞いの検査はプロジェクトのテストに書く
- UIに関わる変更では、`yarn test:vr:docker`も実行する。UIを意図的に変更したときは、`yarn test:vr:docker:update`でベースラインを再生成してコミットに含める
- Vitestは型を検査しない。テストが成功しても、型エラーは`yarn build`でしか検出できない
- `vitest.config.ts`にプロジェクトを追加したら、`scripts/vitest-project-groups.js`にも登録する（登録しないと、設定の読み込みに失敗する）
- React Compilerの有無で動作が変わる不具合が疑われるときは、`BGE_NO_COMPILER=1 yarn test:unit`を実行し、React Compilerが原因かどうかを切り分ける（CIは、有効な場合と無効な場合の両方でテストする）

## 依存関係の追加

### バージョンの指定

- バージョンは固定する（`yarn add foo@1.2.3`）。`^`や`~`は付けない（`.yarnrc.yml`の`defaultSemverRangePrefix: ''`で、付かないように設定している）
- 公開するパッケージの`dependencies`（モノレポ外のパッケージ）と`peerDependencies`だけは、`^`の範囲で指定する（`yarn add foo@^1.2.3`）
  - 利用者の環境で、依存パッケージがリリース時より古いバージョンに重複排除されたり、`react`のバージョンが少し違うだけでピア依存の条件を満たさなくなったりするのを防ぐためである。`dependencies`の範囲の下限は、`.github/renovate.json`の`rangeStrategy: bump`のルールによって、更新のたびに引き上げられる（コミットは`fix(deps)`）。`peerDependencies`は`widen`なので、Renovateは下限を引き上げない
  - モノレポ内のパッケージ同士の依存（lernaの`--exact`）、`devDependencies`、privateの`storybook`は固定する。この規則に合わない指定があると、`scripts/published-ranges.spec.mjs`（`yarn test --project scripts`）が失敗する
- 公開から一定期間はインストールしないという利用者側のサプライチェーン対策は、利用者の設定でしか有効にできない。READMEと`SECURITY.md`で設定を推奨している
- `playwright`のバージョンを変更するときは、`checks.yml`（2か所）と`Dockerfile.vr`のイメージタグ（`mcr.microsoft.com/playwright:v<バージョン>-noble`）も同じバージョンにする
  - ブラウザのビルドはバージョンごとに異なり、一致していないと`Executable doesn't exist`というエラーになる。Renovateは、npmのバージョンに連動して1つのPRですべてを更新する（`renovate.json`のcustom manager）。食い違いを検出する検査はないので、手動で変更するときは、すべてを更新する
  - イメージはダイジェストで固定しない。ダイジェストはタグより優先されるので、タグだけを更新すると古いブラウザが使われ続ける

### GitHub Actions

`uses:`は、コミットSHAで固定し、完全なバージョンをコメントに書く（`# v7.0.1`）。

- コメントがメジャーバージョンのタグ（`# v7`）だと、Renovateは、公開からの日数（`minimumReleaseAge`の3日）を計算する対象のバージョンを特定できない。`renovate/stability-days`が保留のままになり、更新は自動でマージされない
- 固定していない`uses:`があると、Renovateは、`renovate.json`の`helpers:pinGitHubActionDigestsToSemver`に従って、コミットSHAと完全なバージョンのコメントに書き換えるPRを作成する。このため、この書き方を検査するCIはない。このPRの更新の種類は`pinDigest`で、`renovate.json`の自動マージの対象に含まれていないので、手動でマージする
- コメントのバージョンとコミットSHAが対応しているかは検査されない。SHAを手動で変更したら、コメントも更新する
- `v3`では、RenovateがSHAを更新するPRを作成しないので、手動で更新する

### 追加した後の確認

- モノレポ内のパッケージ間の依存を追加したら、同じ変更でARCHITECTURE.mdの依存グラフも更新する（食い違うと、CIの`yarn verify:architecture-graph`が失敗する）。追加してよい向きかどうかは、ARCHITECTURE.mdの「依存の向き」で判断する
- `.github/renovate.json`の`packageRules`を確認し、既存の`groupName`のグループに含めるか、新しいグループを作成するかを判断する。片方だけバージョンを上げた状態で、ビルドか型チェックが失敗する組み合わせは、同じ`groupName`にする。グループにしないと、Renovateがパッケージごとに別のPRを作成し、片方だけを更新した状態でCIが失敗して、どちらのPRもマージできなくなる
  - `group:monorepos`（`config:recommended`に含まれる）に登録されているモノレポのパッケージ（`@vitest/*`、`@tiptap/*`、`playwright`関連など）は、自動的にグループ化されるので、設定は必要ない
  - 設定が必要なのは、`group:monorepos`に登録されていない、次のような組み合わせである。Renovateは、これらの関係を推測できない
    - 本体と型定義（`debug`と`@types/debug`）。DefinitelyTypedは別のリポジトリから公開されるので、自動ではグループ化されない
    - ピア依存の関係にある、提供元の異なるパッケージ（`hono`、`zod`、`@hono/zod-validator`）
    - `resolutions`で固定しているパッケージと、それを使うパッケージ
    - 自社の`@d-zero/*`パッケージ
  - 現在のグループは`git branch -r --list 'origin/renovate/*'`で確認できる。名前が`*-monorepo`で終わるブランチは、`group:monorepos`によるグループである

## ドキュメントの原則

情報の種類によって、書く場所を決める。コードにはHow、テストコードにはWhat、コミットログにはWhy、コードコメントにはWhy notを書く（Whyが必要なときはWhyも書く）。

- 公開API（export）のJSDocは、APIの利用者に向けて書く。実装を読まない人にもエディタのホバーで表示されるので、WHAT、HOW、WHYを書き、`@example`を必ず付ける。主要な公開APIはREADMEにも載せる
- 公開しないAPIのJSDocは必須ではない。複雑な内部モジュールの設計の理由（WHYとWhy not）は、ファイル先頭のJSDocに書くことを推奨する
- READMEには、利用者向けの使い方だけを書く。内部の実装の解説やファイルの一覧は書かない
- ARCHITECTURE.mdは索引である。全体像、境界と責務、依存の向き、不変条件と制約、変更の種類ごとの参照先だけを書き、実装の詳細は書かない
- 複数の段階がある作業手順は、`.claude/skills/`にスキルとして置く。ARCHITECTURE.mdからはスキル名で参照する
- 実装の計画を知らないと分からない言葉（PhaseやStepの番号、「本PR」「今回」「旧実装」「導入予定」など）を、JSDoc、テスト名、ドキュメントに書かない。現在の動作と、意図的に実装していないことの理由（Why not）を、計画を知らなくても分かるように書く。コードコメント、JSDoc、テスト名にはIssueやPRの番号も書かず、理由そのものを書く（PRの本文とコミットメッセージは例外）
- ドキュメントと実装が矛盾しているときは、実装の詳細なら実装を正としてドキュメントを修正する。ARCHITECTURE.mdの依存の向きや不変条件と矛盾しているときは、実装が設計に違反していないかを先に調査する

## パッケージ構造のルール

- `package.json`の`exports`には追加だけを行い、既存の公開パスを削除しない。モノレポ内のパッケージ同士でも、`exports`を通してのみアクセスする
- 公開するAPIを厳選する。`exports`でまとめて公開しない
- 依存してよいのは、ARCHITECTURE.mdの依存グラフに矢印がある組み合わせだけである。新しい矢印は、「依存の向き」に反しないことを確認してから追加する

## 判断基準

変更、修正、レビューの指摘を採用するかどうかは、次の2つで判断する。

1. CMSに埋め込むブロックエディタとして、編集操作がブロックの定義（`blocks`のアイテム）どおりのHTMLを生成して保存し、保存済みのページ（v3互換の`legacy`と`migrator`で扱うものを含む）を壊さないこと
2. ARCHITECTURE.mdの依存の向きと不変条件を守ること

製品の振る舞いに関わらない変更（ツール、ドキュメント、CI、スキル）では、「宣言した意図に対して正しいか」と「既存のコードと一貫しているか」で判断する。実装コスト、差分の大きさ、影響する件数、「軽微である」ことは判断の基準にせず、見送り、先送り、質問の理由にもしない。

- 基準で判断できることは、質問せずに実行する。質問するのは、基準で判断できないことと、リポジトリの外に書き込むことだけである（質問の種類は`impl`スキルで定義する）
- Claudeは「持ち越す」「スキップする」「そのままにする」を自分で判断しない。決めるのは、質問に回答するユーザーである。応答、PRの本文、コミットに「あとで」「別PRで」「意図的に変更しない」と書くときは、根拠となる質問と回答を示せなければならない
- レビューの指摘は、修正するか、証拠を添えてユーザーに提示する。「誤検知」「元からあった」「意図どおり」は、ユーザーに判断を求めるための主張であり、Claudeだけの判断で指摘を取り下げる理由にはならない

## セキュリティ

### 機密情報の取り扱い

- `.env`や`.env.*`などの機密ファイルを、読み取り、編集、コミットしない（どれが機密ファイルかは`.gitignore`を参考に判断する）
- コミットの前に`git diff --staged`を実行し、機密情報（APIキー、トークン、パスワード、企業名、顧客情報）が含まれていないことを確認する
- サンプル値には、例示用に予約された値を使う。ドメインは`example.com`、`*.example`、`*.test`など（RFC 2606、RFC 6761）、IPアドレスはTEST-NETとする。実在する無関係なドメイン、取得していない架空のドメイン、案件を特定できる名前、実データの一部を成果物に残さない（詳細は`.claude/skills/git/SKILL.md`の「サンプル値のチェック」）
- 環境変数の値やシークレットをコードに直接書かない

### サプライチェーン対策

- `yarn dlx`は使わない。ローカルのパッケージではなく、リモートのパッケージを直接実行するので、サプライチェーン攻撃に対して脆弱である
- `npx`は原則として使わない。`package.json`のscriptsで定義したコマンドを`yarn <script>`で実行する
- 新しい依存パッケージは慎重に追加する。既存の依存パッケージで解決できないかを先に確認し、`yarn add`の前に、パッケージの信頼性（ダウンロード数、メンテナンスの状況、既知の脆弱性）を確認する
- `yarn.lock`を手動で編集しない
- `.yarnrc.yml`の保護設定を無効にしない。`enableScripts: false`（依存パッケージのinstallとpostinstallを実行しない）と`npmMinimalAgeGate: 3d`（公開から3日未満のパッケージを拒否する）は、サプライチェーン攻撃への対策である。公開直後の自社パッケージを取り込むために一時的に外したときは、`yarn.lock`が確定した後に**必ず元に戻してコミットする**

## スキル

| スキル           | パス                                                                          | 用途                                                                                                                                                                                         |
| ---------------- | ----------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Grill me         | `.claude/skills/grill-me/SKILL.md`                                            | 計画や設計の前提をユーザーに質問し、合意を形成する                                                                                                                                           |
| Plan review      | `.claude/skills/plan-review/SKILL.md`                                         | プランモードの計画（`impl`の計画フェーズ）を、別のコンテキストのサブエージェントでレビューする。判定が「書き直す」なら、計画全体を書き直して再びレビューする（`/plan-review`でのみ起動する） |
| Impl             | `.claude/skills/impl/SKILL.md`                                                | 合意済みの計画を実装・検証し、持ち越しをIssueにして、PRを作成する。マージ後の確認も行う                                                                                                      |
| Git              | `.claude/skills/git/SKILL.md`                                                 | コミットの規約、コミット前の内容の確認、破壊的変更の扱い                                                                                                                                     |
| PR               | `.claude/skills/pr/SKILL.md`                                                  | PRの作成手順（baseの取り込み、本文の構成、CIの監視。pushはユーザーが実行する）                                                                                                               |
| Merged           | `.claude/skills/merged/SKILL.md`                                              | マージ後の手順（外部の作成者への完了コメント、Issueへの報告）                                                                                                                                |
| Analyze issue    | `.claude/skills/analyze-issue/SKILL.md`                                       | Issueの種別、重要度、領域のラベルを判断する（Issueの分類が話題になると、自動で読み込まれる）                                                                                    |
| Create issue     | `.claude/skills/create-issue/SKILL.md`                                        | 原因まで調査してIssueを作成する（持ち越しもここでIssueにする）                                                                                                                               |
| npm publish      | `.claude/skills/npm-publish/SKILL.md`                                         | リリース（`dev`から`main`へのマージ、バージョンの更新、公開の監視と検証）                                                                                                                    |
| Major rotation   | `.claude/skills/major-rotation/SKILL.md`                                      | リリース系列の移行（v4の正式リリース、次のメジャーバージョンの開始、v3の終了）                                                                                                               |
| Refactor         | `.claude/skills/refactor/SKILL.md`                                            | テストファーストのリファクタリング                                                                                                                                                           |
| Product Manager  | `.claude/skills/product-manager/SKILL.md`                                     | リポジトリの分析、ドキュメントの整合性の確認、PRのレビュー                                                                                                                                   |
| QA Engineer      | `.claude/skills/qa-engineer/SKILL.md`                                         | コードレビュー、テスト品質の確認                                                                                                                                                             |
| TipTap extension | `.claude/skills/tiptap-extension/SKILL.md`                                    | `custom-element`のWYSIWYGに、TipTap拡張とツールバーボタンを追加する手順                                                                                                                      |
| Hono             | `.claude/skills/hono/SKILL.md`（`.agents/skills/hono`へのシンボリックリンク） | Hono公式のエージェントスキル。ルーティング、ミドルウェア、JSX、テスト、WebSocketなどのAPIリファレンス。更新はユーザーが手動で行う（`npx skills add ...`）                                    |

リポジトリのルートにある`skills/`（`editing-burger-editor-pages/`と`building-burger-editor-projects/`）は、**利用者に配布する**BurgerEditorの操作用スキルである。`.claude/skills/`にある開発用のスキルと混同しない。

## 作業の手順

- 変更を開始する前に、パッケージの構造、依存関係、`exports`の現状を確認する
- 変更した後に、「パッケージ構造のルール」と、ARCHITECTURE.mdの依存の向きと不変条件に違反していないかを確認する
- 合意したスコープの外を変更しない
