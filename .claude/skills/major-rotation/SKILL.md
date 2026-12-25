---
name: major-rotation
description: リリース系列の移行（v4の正式リリース、次のメジャーバージョンの開始、旧系列のv3の終了）の手順。系列の定義、Renovate、CI、SECURITY.md、ドキュメント、GitHubの設定をまとめて切り替える
when_to_use: 系列の移行のIssue（rotation、end of support）を渡されたときと、ユーザーが「v4を正式版にする」「v3のサポートを終える」「次のメジャーを始める」「/major-rotation」と指示したとき。`npm-publish`スキルで`promote=stable`のRelease PRを作成する前にも読む
disable-model-invocation: true
---

系列は`.github/release-lines.json`で定義する。この手順では、最初に定義を変更し、`release-automation lines-check`が報告する食い違いを修正していく。

現在の系列は、`dev`（現行系列のv4。alphaの段階で、`main`から公開する）と`v3`（旧系列。`v3`から公開する）である。v3は、v4の正式版の公開までは脆弱性の修正と不具合の修正、その後は脆弱性の修正だけを受け付け、v4の正式版の公開日から12か月で終了する。

リポジトリの外への書き込み（ブランチの作成とロック、Ruleset、Environment、dist-tag、Issueのクローズ）は、対象と内容を提示してユーザーの承認を得てから行う。npmの設定（dist-tagとTrusted Publisher）を変更するコマンドは、2段階認証が必要なので、ユーザーが実行する。

# 1. 移行の種類の確認

| きっかけ                                                     | 移行                                    |
| ------------------------------------------------------------ | --------------------------------------- |
| ユーザーが、v4を正式版にするよう指示した                     | A. v4を正式版にする                     |
| rotationのIssue（`Rotate the release lines after vX.0.0`）   | B. 正式版の公開後の整理                 |
| end of supportのIssue（`End of support for vN on ...`）      | C. 旧系列の終了                         |
| ユーザーが、次のメジャーバージョンを始めるよう指示した       | D. 次のメジャーバージョンの開始         |
| ユーザーが、次のメジャーバージョンを正式版にするよう指示した | E. 次のメジャーバージョンを正式版にする |

対象のメジャーバージョンと移行の種類を、1つずつユーザーに確認する。

# 2. 移行ごとの変更

## A. v4を正式版にする

`dev`はv4のプレリリース（alpha）である。`dev`のRelease PRを段階ごとに昇格させて、正式版にする。

1. `npm-publish`スキルで、`promote=beta`、`promote=rc`、`promote=stable`の順にRelease PRを作成し、公開する。段階を省略するかどうかは、ユーザーが決める。公開するたびに、全パッケージのdist-tagを確認する（`dev`の系列の定義で`distTag`に`latest`を指定している間は、`beta`と`rc`も`latest`で公開される）
2. 正式版（`promote=stable`）のRelease PRには、v3の定期的なlock file maintenanceを停止するRenovateのルール（`release-automation: lock file maintenance stopped on security-only lines`）の追加が含まれる。このルールを手動で削除しない。`.github/renovate.json`は`release-automation`が`JSON.stringify`で書き込むので、短い配列も複数行になる。prettierの整形と食い違い、`yarn lint`の差分でCIが失敗するのを防ぐため、`.prettierignore`で対象から除外している
3. 公開した後に、**全パッケージの`latest`が`4.0.0`を指していること**を`npm dist-tag ls <package>`で確認する。`latest`が更新されていないパッケージがあれば、`npm-publish`スキルの「失敗したとき」のとおりに、同じジョブを再実行する
4. 確認した後に、`.github/release-lines.json`の`dev`と`v3`の`distTag`を外す（`dev`と`v3`の両方のブランチで、同じ内容にする）。外すと、v4の正式版は`latest`、v4の正式版が公開された後のv3のリリースは`v3`で公開される
5. `SECURITY.md`の「インストールするバージョン」の節を、現在の状態に合わせて更新する（正式版の公開まで`latest`でプレリリースを配布すること、v3を`v3-legacy`で公開すること、正式版の公開後にdist-tagが`v3`に変わることを書いた部分）。`v3`の行には、サポート終了日を書く（`release-automation classify`が出力する日付。`lines-check`が検査する）
6. v3の保守の対象が脆弱性の修正だけになったことを、ルートの`CLAUDE.md`の「ブランチ構成」と、`v3`ブランチの`CLAUDE.md`（PRのbaseは`v3`）に書く。`v3`ブランチは別のコードベースなので、ファイルを1つずつ確認する（下の「`v3`ブランチのファイル」）
7. 正式版の公開後の最初の3.xのリリースで、公開されたパッケージに`v3`のdist-tagが付いたことを、`npm dist-tag ls <package>`で確認する（対象は、リリースのコミットの差分に`package.json`が含まれるパッケージ。4つすべてとは限らない）

## B. 正式版の公開後の整理

Issueに書かれた公開の結果と、lock file maintenanceが停止したことを確認してから、次の作業を行う。

1. 系列の定義の旧系列に、`successorStable`を書かない（`v<新>.0.0`のタグから判定される）
2. `SECURITY.md`の旧系列の行に、サポート終了日を書く
3. 旧系列の次の公開で、`v<旧>`のdist-tagが付くことを確認する。`latest`が新しいメジャーバージョンを指していることも確認する
4. 「3. 系列名を書いている場所」のうち、まだ変更していないものを修正する

## C. 旧系列の終了

**終了日より前に、系列を終了させるPRのマージと設定の変更をしない**。PRの準備はしてよい。

終了日以降に、次の作業を行う。

1. 系列の定義から、終了する系列を削除する
2. Renovateの`baseBranchPatterns`と、旧系列のルール（`release-automation: previous lines take vulnerability fixes and lock file maintenance only`）から、終了する系列を削除する。`vulnerabilityAlerts`は、`dev`の脆弱性の修正に必要なので残す。公開パッケージの範囲を`bump`するルールの`matchBaseBranches: ["dev"]`は、`lines-check`が検査しないので、目視で確認する
3. ワークフロー（`test.yml`、`full-ci.yml`、`verify-release-pr.yml`、`publish.yml`）の`branches:`から削除する
4. `SECURITY.md`の行を「End of life」にする。`CLAUDE.md`の表も合わせて修正する
5. `v3`ブランチの`CLAUDE.md`と`README.md`に「サポート終了」と書く（PRのbaseは`v3`）。この変更は、ブランチをロックする前にマージする
6. ブランチをロックする（ブランチもタグも削除しない。`/repo-setup`の`references/rulesets.md`の「系列でないブランチのロック」）。Rulesetの`approvals`の対象と、Environmentの`release`のDeployment branchesからは外す
7. `dev`にある、v3のリリースについての記述を削除するか、「終了」に書き換える。対象は、`npm-publish`スキルの「v3のリリース」の節、その節に関係する記述（冒頭の`description`と`when_to_use`）、ルートの`CLAUDE.md`の「`v3`への変更」の節である
8. 終了した系列の`release-blocker`のIssueと、脆弱性の監査のIssue（`Vulnerable dependencies on v3`）に、系列が終了したことを書いて閉じる

## D. 次のメジャーバージョンの開始

前提：`dev`が正式版である（`release-automation classify`の出力で、現行系列が`[stable]`）。プレリリースの段階なら、開始できないことをユーザーに報告して停止する。

1. `dev`の先頭から、`v<次>`ブランチを作成する
2. 系列の定義に`{ "branch": "v<次>", "role": "next" }`を追加する
3. 「3. 系列名を書いている場所」に挙げた場所を修正する
4. `v<次>`のRulesetを作成し、承認を求めるRulesetの`approvals`の対象に`v<次>`を追加する（`/repo-setup`の`references/rulesets.md`の「次メジャー系列のブランチ」）。`approvals`の対象にないブランチのPRは、Approveがなくてもマージできてしまう
5. `v<次>`の`package.json`と`lerna.json`のバージョンを`<次>.0.0-alpha.0`にするPRをマージした後に、`Release PR`ワークフローを手動で起動して、最初のRelease PRを作成する

## E. 次のメジャーバージョンを正式版にする

前提：`v<次>`がrcの段階まで進んでいる。

1. 現行の最新の正式版のタグから、`v<現行>`ブランチを作成する：`git push origin v<現行の最新タグ>^{commit}:refs/heads/v<現行>`。Rulesetも作成し、`approvals`の対象に追加する（`references/rulesets.md`の「旧系列のブランチ」）
2. 系列の定義を変更する。`dev`は現行系列のままにし、`v<現行>`を`previous`として追加し、`v<次>`を削除する
3. `v<次>`を`dev`にマージするPRを作成する（`dev`のバージョンが`<次>.0.0-rc.n`になる）。系列の定義の変更も同じPRに含める
4. 「3. 系列名を書いている場所」に挙げた場所を修正する。`v<現行>`には、旧系列に必要なファイルをそろえるPRを別に作成する（PRのbaseは`v<現行>`。`references/workflows.md`の「系列のブランチに置くもの」）
5. マージした後に、`Release PR`ワークフローを`promote=stable`で手動で起動する（`npm-publish`スキル）。このRelease PRには、旧系列になる`v<現行>`の定期的なlock file maintenanceを停止するRenovateのルールが含まれる
6. `v<次>`ブランチをロックする（削除しない）
7. 公開した後は、「B. 正式版の公開後の整理」に進む

# 3. 系列名を書いている場所

- `.github/release-lines.json`
- `.github/renovate.json`（`baseBranchPatterns`、旧系列のルール、公開パッケージの範囲を`bump`するルールの`matchBaseBranches`）
- `.github/workflows/*.yml`の`branches:`
- `SECURITY.md`
- `CLAUDE.md`の「ブランチ構成」と、スキル（`git`、`impl`、`pr`、`merged`、`npm-publish`）に書いたブランチ名
- GitHubのRuleset（ブランチごとのRulesetと、`approvals`の対象）と、EnvironmentのDeployment branches
- GitHubのIssueのラベル`v<番号>`（次メジャー系列の開始時に作成し、系列の状態が変わるたびに説明と色を変更する。終了した系列のラベルは削除しない。`/repo-setup`の`references/labels.md`を参照）

`release-automation lines-check`は、最初の4つの一部を、そのブランチにあるファイルで検査する。`branches:`に足りない系列を検出するのは`test.yml`だけなので、ほかのワークフローと残りの場所は目視で確認する。

## `v3`ブランチのファイル

`v3`ブランチは別のコードベースなので、`dev`の`lines-check`では検査されない。系列を移行するたびに、`v3`から作成したブランチで次のファイルを確認する（PRのbaseは`v3`）。

- `CLAUDE.md`：系列の役割、受け付ける変更（脆弱性の修正だけになったか）、終了の期限
- `README.md`：保守する系列の説明
- `.github/workflows/`：`test.yml`、`full-ci.yml`、`publish.yml`の`branches:`（`verify-release-pr.yml`は`dev`のファイルだけが動くので、`v3`には配置しない）

編集したら、そのブランチの`yarn test`を実行する。

# 4. 検証

- [ ] `release-automation classify`のエラーが0件で、系列が意図したとおりである
- [ ] `release-automation lines-check`のエラーが0件である
- [ ] `yarn build`の後の`yarn lint`（`lint:renovate`を含む）が成功し、作業ツリーに差分がない（CIがlintの後に差分を検査する）
- [ ] 各系列のブランチへのPRで、`ci-ok`と`full-ci-ok`が実行される
- [ ] 次のNightlyで、すべての系列のFull CIが起動するか、成功した結果が再利用される
- [ ] 次のRenovateの実行で、Dependency Dashboardの対象のブランチが系列と一致する

すべて満たすまで、Issueを閉じない。
