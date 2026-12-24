---
name: merged
metadata:
  internal: true
argument-hint: '[PR番号]'
allowed-tools: Bash(node ${CLAUDE_SKILL_DIR}/scripts/wait-merged.mjs *)
description: このリポジトリのPRをマージした後の手順。外部の作成者への完了コメント、owner以外が作成したIssueへの報告、デフォルトブランチ以外へのマージで閉じなかったIssueのクローズを行う。ユーザーがマージしたと伝えた後にprスキルが呼び出すか、ユーザーが`/merged <n>`で起動する
---

PR：$ARGUMENTS

# ルール

- 内容をユーザーに提示せずにGitHubへ書き込まない。コメントもクローズも1件ずつ提示し、`AskUserQuestion`（種別：内容の確認）で同意を得てから実行する。応答の本文に質問を書くとターンが終了し、残りの手順が実行されない
- ownerは、このセッションを実行しているメンテナーを指す。`gh api user --jq .login`で1回だけ取得し、`gh pr view <n> --json author --jq .author.login`や`gh issue view <m> --json author --jq .author.login`の結果と比較する
  - 取得されるのは、現在使っている`gh`のトークンの所有者で、メンテナー本人とは限らない（`GH_TOKEN`、bot、別のアカウント）。投稿する文を提示するときに、取得したログイン名も明示する
  - `gh repo view --json owner`は組織を返すので使わない
  - 作成者がbot（`--jq .author.is_bot`が`true`。Renovateなど）なら、ownerと同じように扱う。コメントを待っている人がいないためである

# 手順

1. マージを待つ。上にPR番号がなければ、ユーザーに質問する。`node ${CLAUDE_SKILL_DIR}/scripts/wait-merged.mjs <n>`をBashツールの`run_in_background`で起動し、終了の通知を待つ（出力をポーリングしない）
   - スクリプトは、起動の30秒後にPRの確認を開始し、マージされるかマージキューから外れるまで、30秒ごとに確認する。最初に30秒待つのは、ユーザーが「マージした」と言った時点では、マージキューに追加しただけのことが多いためである。追加した直後はキューへの登録がAPIに反映されず、すぐに確認すると、キューに入っていないオープン状態のPRと判定される
   - 終了コードに応じて対応する
     - `0`（マージされた）：次に進む
     - `3`（オープン状態のままで、マージキューにも自動マージにも登録されていない）：キューのCIが失敗したか、マージ結果にコンフリクトが発生してキューから外れた。または、キューに追加されていない。`gh pr checks <n>`と`gh pr view <n> --json mergeable,mergeStateStatus`で原因を調査し、ユーザーに報告して停止する
     - `2`（マージされずに閉じられた）、`1`（エラー）：出力を提示して停止する
     - `4`（60分たってもマージされていない）：最後の状態を報告し、もう一度起動するかをユーザーに質問する
   - マージされたら`gh pr view <n> --json state,mergedAt,baseRefName,author,closingIssuesReferences`を実行する
2. ownerを取得し、PRの作成者と、リンクされた各Issueの作成者がownerかどうかを判定する
3. PRの作成者がowner以外のときだけ、PRに完了コメントを付ける。マージされた内容、意図的に含めなかったもの、計画と結果が異なる点を書く。PR本文はレビューの前に書かれているので、実際にマージされた内容をこのコメントで記録する。owner自身のPRには付けない（PR本文と会話に記録がある）
4. リンクされたIssueの作成者がowner以外のときだけ、そのIssueに報告コメントを付ける。どのPRで何を行ったかを書く。ownerが作成したIssueには報告しない（PRに書かれていて、ownerは返信を待っていない）
5. デフォルトブランチ以外（`v3`や次のメジャーバージョンの系列など）へのPRでは、リンクされたすべてのIssueが閉じられたかを確認する。`Fixes #N`ではIssueが閉じられないので、作成者にかかわらず`gh issue view <m> --json state`を実行し、オープン状態なら`gh issue close <m> --reason completed`で閉じる。手順4で報告コメントを付けるIssueでは、`--comment "Fixed by #<n> (merged into <base>)."`を付けて、報告とクローズを一度に行う
6. 投稿したコメントと、閉じたIssueを報告する
