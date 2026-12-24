---
paths:
  - 'vitest.config.ts'
  - 'scripts/vitest-project-groups.js'
  - 'scripts/run-vitest-groups.mjs'
---

# Vitestのプロジェクト

- プロジェクトを追加したら、`scripts/vitest-project-groups.js`の`VITEST_PROJECT_GROUPS`に1回だけ登録する。登録漏れ、重複、存在しない名前があると、設定の読み込み時に例外が発生する
- 1つのグループは1つのプロセスで実行される。ブラウザを使うプロジェクトはメモリの使用量が多いので、配置するグループは、`scripts/vitest-project-groups.js`のJSDocにある目安に従って決定する（目安に合っているかは自動では検査されない）
- React Compilerの影響を受けるプロジェクトは、`package.json`の`test:no-compiler:unit`の`--project`にも追加する
- `BGE_NO_COMPILER`の処理は、`scripts/react-compiler-babel.js`に集約している
