# CLAUDE.md — BurgerEditor `v3`ブランチ

このファイルは Claude Code (claude.ai/code) がこのリポジトリの **`v3`ブランチ** で作業する際のガイダンスです。

## このブランチ（`v3`）の役割

`v3`ブランチは BurgerEditor **3.x 系の保守ライン（`maintenance`）**です。v4 系の開発とは**独立**しており、`v3`を`dev`/`main`にマージしません。

受け取るのは脆弱性修正と不具合修正だけです。v4 の正式版の後は脆弱性修正のみになり、v4 の正式版の公開日から 12 か月で終了します（[SECURITY.md](https://github.com/d-zero-dev/BurgerEditor/blob/dev/SECURITY.md)）。新機能は入れません。依存の更新も、脆弱性修正に必要なもの（メジャーを含みうる）だけです。

例外は、公開しない開発用パッケージ`@burger-editor/storybook`だけです。保守の修正が管理画面を壊していないかを、baserCMS を動かさずに確かめる道具として置いています（[下の節](#burger-editorstorybook開発用の-private-パッケージ)）。利用者には届かず、v3 の終了とともにブランチごと役目を終えます。

## ブランチ戦略

| ブランチ | 用途                                                                      | 系統 |
| -------- | ------------------------------------------------------------------------- | ---- |
| `v3`     | 3.x 系の保守ライン（**このブランチ**）                                    | 3.x  |
| `dev`    | v4 開発のデフォルトブランチ。PR は merge queue 経由でここへマージ         | 4.x  |
| `main`   | v4 のリリース元。自動で作られる Release PR のマージで npm publish（OIDC） | 4.x  |

- `v3`の変更は`v3`ブランチ内で完結させる。`dev`/`main`へ混ぜない
- リリースタグ（`v*`）は Publish App だけが作る（GitHub Rulesets で保護）
- ラインの定義（どのブランチがどの役割か）は`dev`の`.github/release-lines.json`が持つ。このブランチの`.github/release-lines.json`はその写しで、`release-automation lines-check`が読む（同じ内容に保つ。`.github/renovate.json`も`dev`の写しで、Renovate は読まず`lines-check`が読む）。この表と食い違いが出たら`dev`側が正

## 作業・コミットのルール

- **`v3`に作業のコミットを直接積まない**: `v3`から`git switch -c <topic>`でトピックブランチを切り、base を`v3`にして PR を作る。リリースのコミットは Release PR が作る（`.husky/pre-commit`の`release-automation guard`が直接コミットを止める）
- **リポジトリ外の設定**: `v3`の ruleset が、PR と必須チェック`ci-ok`・`lines-check`・`full-ci-ok`を要求し、force push と削除を止める。承認を 1 つ求めるのは、`dev`と共通の ruleset `approvals`（admin は承認だけ免除）。`dev`と違って merge queue はない。bypass は admin ロール（PR を経由するとき）だけ。`release-pr-verified`は必須にしない（公開処理が公開前に Release PR を確かめる）。Environment `release`は`main`と`v3`からの実行だけを許す
- **Renovate**: 設定は default branch（`dev`）の`.github/renovate.json`だけが読まれる。この branch に置いても無視される。`v3`へ出るのは脆弱性修正と lock file maintenance の PR だけで、ブランチ名は`renovate/v3-*`
- **GitHub Actions の digest は手で更新する**: ワークフローの`uses:`は commit の digest で固定している（コメントはその版）。`v3`の Renovate は digest の更新を出さないので、更新するときは手で版を確かめて digest とコメントを直す
- **未リリースの変更**: 利用者に届く変更が`v3`にマージされて 3 日たつと、`dev`の`release-pr.yml`が`v3`向けの Release PR を作る。Nightly（`dev`の`nightly.yml`）が`v3`の Full CI を毎日起動し、脆弱性を監査する

## リリース

- **正式版だけを公開する**。v3 の Release PR は正式版だけを提案する（プレリリース（`-alpha`・`-beta`・`-rc`）は v4 の dist-tag を動かすため）
- リリースは Release PR で行う（`dev`の`npm-publish`スキルの「v3 のリリース」）。`v3`向けの Release PR をマージすると、`publish.yml`が発火して、npm へ publish し、版と dist-tag を確かめる。タグは Publish App が作る。公開は`lerna publish from-package`なので、部分的に失敗しても、同じジョブの再実行（Actions の「Re-run」）で、まだ公開されていないパッケージだけが公開される
- dist-tag は`.github/release-lines.json`の`distTag`が決める（`v3`は`v3-legacy`。`latest`は v4 が使う）。v4 の正式版の後は`distTag`を外し、`release-automation publish`が決める`v3`になる。`latest`を古いメジャーに動かす公開は、公開の前にエラーで止まる
- **コミットの`BREAKING CHANGE`や`!`は書かない**: Release PR は conventional commits から版を決めるので、それがあるとメジャーを超える（4.0.0）。PR の`commit-check`が、そのコミットを拒否する

## パッケージ構成

| パッケージ                    | 役割                                                                                                                                                                                                     |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@burger-editor/blocks`       | ブロック・タイプ定義（`src/block/`・`src/type/`）                                                                                                                                                        |
| `@burger-editor/client`       | 管理画面 UI。admin の JS/CSS をビルド（`dist/js/admin/`・`dist/css/admin/`）                                                                                                                             |
| `@burger-editor/runtime`      | 公開側 JS ランタイム（`bge_functions.min.js`：画像ポップアップ / gallery / google-maps / youtube / migration）。ライブラリ非依存（jQuery 不要）。IIFE で`window.BgE`を生やし DOMContentLoaded で自動実行 |
| `@burger-editor/css`          | 公開側スタイルの配布（`bge_style_default.css`）                                                                                                                                                          |
| `@burger-editor/frozen-patty` | HTML↔JSON 双方向変換。client(admin) のみが利用                                                                                                                                                           |
| `@burger-editor/storybook`    | 管理画面（admin）を再現する Storybook。**公開しない開発用の private パッケージ**。写した素材と使い方は[README](packages/@burger-editor/storybook/README.md)                                              |

> [!IMPORTANT]
> **`@burger-editor/frozen-patty`は 0.11.0 のソースに固定する。** `package.json`の`version`はモノレポ統一の 3.x 系の版数だが、中身は 0.11.0。v4 版はフィールド名の camelCase 正規化・`innerHTML`の trim などで v3 と非互換になるため、**v3 では v4 版へ上げない**（renovate / `yarn upgrade`での更新に注意）。固定するのは挙動であり、`yarn lint`による整形は受け入れる。

### `@burger-editor/storybook`（開発用の private パッケージ）

- 公開しない。Release PR を作るかどうかは、公開パッケージの出荷ファイルの内容が決めるので、このパッケージだけの変更では作られない。ただし、コミットの種別は次の Release PR の版を決める（`feat`が 1 つあると minor に上がる）ので、このパッケージだけの変更は`chore`・`test`・`docs`のコミットにする
- 保守の方針: Storybook などの依存は、脆弱性の修正（Renovate の`[security]`）と lock file maintenance 以外は追わない。v3 の終了とともに、ブランチごと役目を終える
- `src/fixtures/`は baserCMS のリリースから写した素材。手で編集せず、`yarn workspace @burger-editor/storybook import-fixtures <baserCMS リポジトリ> [<ref>]`（`ref`の既定は`5.4.3`）で作り直す（lint・整形の対象外。`README.md`だけは手で書く）
- 使うには、先にルートで`yarn build`を実行する（client・css・frozen-patty の成果物が要る）。ルートの`yarn dev`（`lerna run dev`）は、このパッケージの Storybook（http://localhost:6006）も起動する
- テストは`yarn test --project storybook`、型チェックと`storybook build`は`yarn build --scope @burger-editor/storybook`

## パッケージ管理

- **npm は使用禁止。常に yarn を使う**（`yarn@4`/Yarn Workspaces + Lerna）

```bash
yarn install
yarn add <package>
yarn remove <package>
```

- **バージョンは固定で追加する**（`yarn add foo@1.2.3`）。`^`/`~`を付けない（`.yarnrc.yml`の`defaultSemverRangePrefix: ''`で既定化されている）
- **`.yarnrc.yml`の保護設定を無効化しない**: `enableScripts: false`（依存の install/postinstall を実行しない）と`npmMinimalAgeGate: 3d`（publish 後 3 日未満のパッケージを拒否）はサプライチェーン対策

### `resolutions`（脆弱性の修正）

`package.json`の`resolutions`は、上流が古い版を完全固定している（または古い範囲を要求している）ために、Renovate の更新では直せない脆弱性を直す。v3 の Renovate は脆弱性修正と lock file maintenance しか出さないので、上流の更新を待てない。これらは開発・ビルドツールの依存だけで、利用者に届く`@burger-editor/*`の`dependencies`・`peerDependencies`は変えていない。

- `nx/undici`以外は、`yarn.lock`の記述子（`tar@npm:^7.4.3`のように、依存が要求している範囲）ごとに書く。パッケージ名だけで書くと、別のメジャーを使う依存（ESLint の`minimatch` 3.x など）まで引き上げて壊す
- キーが依存の要求と食い違うと、脆弱な版が戻る（Nightly の監査が Issue を作る）。逆に、要求元がなくなったキーは、yarn が何も言わずに残る。キーを 1 つ外して`yarn install --immutable`が通れば、そのキーは不要
- 固定する版は、各勧告の修正版を満たす最小のメジャーに合わせている。修正版が次のメジャー（`tar` 7→8、`glob` 7・13→14、`minimatch` 10→11、`tmp` 0.0→0.2、`css-what` 7→8、`commitizen` 4→6）にしかないため、上流が要求していない版を強制している
- 外すとき（上流を更新したとき）は、キーを消して`yarn install`し、`yarn npm audit --all --recursive --no-deprecations`が空であることと、下の「確かめたこと」を確かめ直す。v3 は終了までの保守ラインなので、上流が変わらない限り外さなくてよい

| キー（`resolutions`）                                  | 固定する版 | 要求している上流                                                                                                                                                                    | 外せる条件                                                                  |
| ------------------------------------------------------ | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `tar@npm:7.5.22`、`tar@npm:^7.4.3`                     | 8.1.8      | `lerna`が`7.5.22`を完全固定。`pacote`が`^7.4.3`                                                                                                                                     | `lerna`と`pacote`が 8.0.2 以上を要求したとき                                |
| `semver@npm:7.8.5`                                     | 7.8.6      | `lerna`と`nx`が完全固定                                                                                                                                                             | `lerna`と`nx`が 7.8.6 以上を要求したとき                                    |
| `minimatch@npm:10.2.5`、`10.2.6`、`^10.0.3`、`^10.2.2` | 11.0.13    | `nx`と`@nx/devkit`（`10.2.5`）、`lerna`（`10.2.6`）、`@npmcli/arborist`（`^10.0.3`）、`typescript-estree`（`^10.2.2`）                                                              | キーごとに、そのキーを要求している上流が 11.0.8 以上を要求したとき          |
| `eslint-plugin-import-x@npm:4.17.1`                    | 4.18.1     | `@d-zero/eslint-config`が完全固定。4.17.1 は`minimatch`の`makeRe`を import するが、`minimatch` 11 にはなく、ESLint が設定の読み込みで落ちる。4.18.0 以上は`minimatch` 11 に対応する | `@d-zero/eslint-config`が`eslint-plugin-import-x` 4.18.0 以上を要求したとき |
| `glob@npm:^13.0.0`、`glob@npm:^13.0.6`                 | 14.0.9     | `@npmcli/package-json`（`^13.0.0`）、`npm-packlist`と`textlint`（`^13.0.6`）                                                                                                        | それぞれが 14.0.6 以上を要求したとき                                        |
| `glob@npm:^7.1.3`                                      | 14.0.9     | `rimraf` 2.6.3（`temp` ← `cz-customizable`）。上流に修正版がない                                                                                                                    | `cz-customizable`が`temp`を使わなくなったとき                               |
| `commitizen@npm:4.3.2`                                 | 6.1.0      | `@d-zero/cz-config`が完全固定。4.3.2 は`glob` 7.2.3 を完全固定で使い、`glob`だけを 14 にすると`glob.sync`が無く落ちる                                                               | `@d-zero/cz-config`が 6 以上の commitizen を要求したとき                    |
| `tmp@npm:^0.0.33`                                      | 0.2.7      | `external-editor` 3.1.0（`inquirer` 6 ← `cz-customizable`）。上流に修正版がない                                                                                                     | `cz-customizable`が`inquirer` 6 を使わなくなったとき                        |
| `css-what@npm:^7.0.0`                                  | 8.1.0      | `svgo` 4.1.0（`cssnano` ← `@burger-editor/css`）と`css-select` 6                                                                                                                    | `svgo`と`css-select`が 8.1.0 以上を要求したとき                             |
| `nx/undici`                                            | 7.30.1     | `nx`が 7.29.0 を完全固定                                                                                                                                                            | `nx`が 7.30.1 以上を要求したとき                                            |

確かめたこと（上流を更新して`resolutions`を外すときも同じ項目を確かめる）:

- `yarn build`・`yarn lint`・`yarn test`が通る。`eslint-plugin-import-x` 4.18.1 は`import type`の並びを変えるので、`yarn lint`が client の 2 ファイルの import を並べ替える
- `yarn build`の成果物（css・client・runtime・frozen-patty）が、変更前の`yarn.lock`でのビルドと一致する
- `lerna`の`packDirectory`が、`@burger-editor/css`の tarball を作って`tar.list`で読める。`tar` 8 の`tar.create`は Node の stream でなく Web ReadableStream を返し、`lerna`の`tempWrite`が`.pipe`を持たない入力を`fs.promises.writeFile`に渡すので動く。`pacote`の`tarball(dir)`と`extract`は`tar` 8 では動かないが、`lerna`は`pacote`の`packument`と`manifest`しか使わない
- `commitizen` 6.1.0 と`cz-customizable`が、Node 24.22.1 と 26 で、コミット種別とスコープのプロンプトまで進む。`commitizen` 6.1.0 の`engines`（`^24.22.3`）は`volta.node`（24.22.1）より新しいが、Yarn は`engines`を強制せず、24.22.1 で動く
- `external-editor`の`edit`（`tmp` 0.2.7）と、`temp`の同期・非同期クリーンアップ（`rimraf` 2.6.3 + `glob` 14）が動く。`rimraf`のコールバック形式の`glob`は、存在しない、かつ`*`・`[`を含むパスを非同期で消すときだけ`glob is not a function`で落ちる。`temp`は存在する絶対パスしか渡さないので踏まない
- `svgo` 4.1.0 の`optimize`が`css-what` 8 で、属性とクラスの選択子を扱える

## ビルド

```bash
# 全パッケージ
yarn build

# 個別パッケージ
yarn build --scope @burger-editor/<package-name>
```

- パッケージ間の依存関係を常に意識する: `yarn lerna list --graph`
- 型チェックはビルドで行う（client/runtime/frozen-patty の`build`が`tsc`を実行する）。vitest も vite も型チェックしないため、テストが通っても型エラーは`yarn build`でしか出ない。frozen-patty の`build`は`tsconfig.build.json`を使い spec ファイルを除外するので、frozen-patty のテストコードは型チェックされない

## テスト

テストは vitest をホスト上で実行する（Docker は使わない）。

```bash
# 全テスト
yarn test

# プロジェクトを絞る（frozen-patty / client / runtime。名前は vitest.config.ts の name）
yarn test --project client

# 単一テストファイル
yarn vitest run path/to/test.spec.ts
```

## リント

```bash
yarn lint        # 自動修正できるものは修正し、textlint と cspell の検査も行う
yarn lint:eslint # ESLint のみ
```
