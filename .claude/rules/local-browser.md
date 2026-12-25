---
paths:
  - 'packages/@burger-editor/local/src/client/**'
  - 'packages/@burger-editor/local/src/protocol/**'
---

# localのブラウザ側（Viteでバンドルする）

- `@burger-editor/cli`は、`@burger-editor/cli/block-op`からのみインポートする。メインのエントリーポイントは`node:fs`や`node:crypto`を読み込むので、ブラウザ向けにビルドできなくなる
- `protocol/`はサーバーとブラウザで共有するので、Nodeの組み込みモジュールに依存させない
- バンドルには`core`が2つ含まれる。編集画面上のブロックはエンジンのメソッド（`getLiveBlocks()`、`applyLiveBlockOp()`、`getLiveBlockIndex()`）で操作し、エンジンを扱うモジュールでは、`core`から型だけを`import type`でインポートする。`core`の関数を直接使うのは、HTML文字列を解析するときだけにする
- アイテムは`@burger-editor/blocks/editor`（ブラウザ専用）からインポートする
- テストの`*.browser.spec.ts`はプロジェクト`local/client-browser`（Chromiumと実際のエンジン）に、それ以外は`local/client`（jsdom）に含まれる
