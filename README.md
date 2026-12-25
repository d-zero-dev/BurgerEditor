# BurgerEditor

[![Test](https://github.com/d-zero-dev/BurgerEditor/actions/workflows/test.yml/badge.svg)](https://github.com/d-zero-dev/BurgerEditor/actions/workflows/test.yml)

BurgerEditorは、プラットフォームに依存しないブロックエディタです。既存のCMSに組み込むことも、ローカル環境で使うこともできます。

## 目的別のガイド

### 既存のCMSに組み込む

既存のCMSやWebアプリケーションにBurgerEditorを組み込む方法は、[@burger-editor/client](./packages/@burger-editor/client/)のREADMEで説明しています。

- BurgerEditorの組み込み方
- `createBurgerEditorClient` APIの使い方
- オプションの一覧と、`FileAPI`の実装例

### ローカルのファイルを編集する

ローカルのファイルをBurgerEditorで編集する方法は、[@burger-editor/local](./packages/@burger-editor/local/)のREADMEで説明しています。

- インストールと起動の方法
- 設定ファイルのカスタマイズ
- カスタムブロックの追加方法

### AIエージェントやスクリプトから操作する

Claude CodeなどのAIエージェントやスクリプトから、ページとブロックを編集できます。

- [@burger-editor/cli](./packages/@burger-editor/cli/)：結果をJSONで出力するCLI（`npx @burger-editor/cli <subcommand>`）
- [@burger-editor/mcp-server](./packages/@burger-editor/mcp-server/)：MCP（Model Context Protocol）サーバー。v3とv4の両方に対応しています
- [skills/editing-burger-editor-pages/](./skills/editing-burger-editor-pages/)：既存のページのブロックを編集するためのスキル
- [skills/building-burger-editor-projects/](./skills/building-burger-editor-projects/)：プロジェクトの構築と、カスタムブロックの作成のためのスキル

スキルは、`npx skills add d-zero-dev/BurgerEditor --skill editing-burger-editor-pages`のように、`--skill`で1つずつ指定してインストールできます。`--skill`を省略すると、両方がインストールの対象になります。

CLIとMCPサーバーでは、次の操作ができます。

- ページとブロックの作成、読み取り、更新、削除
- カタログ、アイテム、スタイルオプションのスキーマの取得

設定ファイル（`burgereditor.config.js`）は、親ディレクトリをさかのぼって自動で検索されます。

## インストールするバージョンとサポート

v4は`dev`ブランチ、v3は`v3`ブランチで開発しています。各バージョンが受け取る修正、サポートの期限、バージョンを指定しないときにインストールされるバージョン（`latest`）、脆弱性の報告の方法は、[SECURITY.md](./SECURITY.md)をご覧ください。

公開しているパッケージは、依存パッケージのバージョンを範囲（`^`）で指定しています。公開された直後のバージョンをインストールしないように、お使いのパッケージマネージャーで、公開からの待ち時間を設定することをお勧めします。

```yaml
# Yarn（.yarnrc.yml）
npmMinimalAgeGate: 7d
```

pnpmでは、`pnpm-workspace.yaml`の`minimumReleaseAge`で同じ設定ができます。

## 開発に参加する

BurgerEditorは、LernaとYarn Workspacesのモノレポです。

- [ARCHITECTURE.md](./ARCHITECTURE.md)：パッケージの全体像、境界と責務、依存の向き、変更の種類ごとの参照先
- [CLAUDE.md](./CLAUDE.md)：コマンド、ブランチ、テスト、依存関係の追加についての規則（AIエージェントと共通）

### パッケージの一覧

| パッケージ                                                                 | バージョン                                                                                                                               | 説明                                                                        |
| -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| [@burger-editor/core](./packages/@burger-editor/core/)                     | [![npm version](https://badge.fury.io/js/@burger-editor%2Fcore.svg)](https://badge.fury.io/js/@burger-editor%2Fcore)                     | エディタエンジン                                                            |
| [@burger-editor/client](./packages/@burger-editor/client/)                 | [![npm version](https://badge.fury.io/js/@burger-editor%2Fclient.svg)](https://badge.fury.io/js/@burger-editor%2Fclient)                 | Reactで実装した編集UI                                                       |
| [@burger-editor/blocks](./packages/@burger-editor/blocks/)                 | [![npm version](https://badge.fury.io/js/@burger-editor%2Fblocks.svg)](https://badge.fury.io/js/@burger-editor%2Fblocks)                 | 標準のブロックとアイテムの定義                                              |
| [@burger-editor/build](./packages/@burger-editor/build/)                   | [![npm version](https://badge.fury.io/js/@burger-editor%2Fbuild.svg)](https://badge.fury.io/js/@burger-editor%2Fbuild)                   | 公開ページ用のランタイムの初期化コードを生成する、Viteとesbuildのプラグイン |
| [@burger-editor/cli](./packages/@burger-editor/cli/)                       | [![npm version](https://badge.fury.io/js/@burger-editor%2Fcli.svg)](https://badge.fury.io/js/@burger-editor%2Fcli)                       | AIエージェント向けのCLI（結果をJSONで出力）                                 |
| [@burger-editor/css](./packages/@burger-editor/css/)                       | [![npm version](https://badge.fury.io/js/@burger-editor%2Fcss.svg)](https://badge.fury.io/js/@burger-editor%2Fcss)                       | ブロックのスタイルシート                                                    |
| [@burger-editor/custom-element](./packages/@burger-editor/custom-element/) | [![npm version](https://badge.fury.io/js/@burger-editor%2Fcustom-element.svg)](https://badge.fury.io/js/@burger-editor%2Fcustom-element) | TipTapを組み込んだWeb Components                                            |
| [@burger-editor/file-io](./packages/@burger-editor/file-io/)               | [![npm version](https://badge.fury.io/js/@burger-editor%2Ffile-io.svg)](https://badge.fury.io/js/@burger-editor%2Ffile-io)               | Node.jsでのファイルの読み書き、設定の読み込み、論理パスの解決               |
| [@burger-editor/frozen-patty](./packages/@burger-editor/frozen-patty/)     | [![npm version](https://badge.fury.io/js/@burger-editor%2Ffrozen-patty.svg)](https://badge.fury.io/js/@burger-editor%2Ffrozen-patty)     | HTMLとJSONを相互に変換するライブラリ                                        |
| [@burger-editor/inspector](./packages/@burger-editor/inspector/)           | [![npm version](https://badge.fury.io/js/@burger-editor%2Finspector.svg)](https://badge.fury.io/js/@burger-editor%2Finspector)           | HTMLの検査と検索のユーティリティ                                            |
| [@burger-editor/legacy](./packages/@burger-editor/legacy/)                 | [![npm version](https://badge.fury.io/js/@burger-editor%2Flegacy.svg)](https://badge.fury.io/js/@burger-editor%2Flegacy)                 | v3のブロックとアイテムのHTMLテンプレート                                    |
| [@burger-editor/local](./packages/@burger-editor/local/)                   | [![npm version](https://badge.fury.io/js/@burger-editor%2Flocal.svg)](https://badge.fury.io/js/@burger-editor%2Flocal)                   | ローカルのファイルを編集するCMS                                             |
| [@burger-editor/mcp-server](./packages/@burger-editor/mcp-server/)         | [![npm version](https://badge.fury.io/js/@burger-editor%2Fmcp-server.svg)](https://badge.fury.io/js/@burger-editor%2Fmcp-server)         | MCP（Model Context Protocol）サーバー                                       |
| [@burger-editor/migrator](./packages/@burger-editor/migrator/)             | [![npm version](https://badge.fury.io/js/@burger-editor%2Fmigrator.svg)](https://badge.fury.io/js/@burger-editor%2Fmigrator)             | バージョン間の移行ツール（現在の機能は、v3のブロックのHTMLの生成だけ）      |
| [@burger-editor/runtime](./packages/@burger-editor/runtime/)               | [![npm version](https://badge.fury.io/js/@burger-editor%2Fruntime.svg)](https://badge.fury.io/js/@burger-editor%2Fruntime)               | 公開ページで動作するブラウザ用のランタイム                                  |
| [@burger-editor/utils](./packages/@burger-editor/utils/)                   | [![npm version](https://badge.fury.io/js/@burger-editor%2Futils.svg)](https://badge.fury.io/js/@burger-editor%2Futils)                   | 共通のユーティリティ関数                                                    |

### 開発の手順

```bash
git clone https://github.com/d-zero-dev/BurgerEditor.git
cd BurgerEditor
yarn install
yarn build
yarn test       # Dockerで実行する（VRのスクリーンショットをCIと一致させるため）
yarn lint
yarn storybook  # 編集UIのコンポーネントの一覧
```

- コミットメッセージは、[Conventional Commits](https://www.conventionalcommits.org/)の形式で書いてください（`yarn commit`で作成できます）
- PRは`dev`ブランチに向けて作成してください。v3系の修正は`v3`ブランチに向けてください（脆弱性の修正と不具合の修正だけを受け付けています）

## ライセンス

**Dual Licensed under MIT OR Apache-2.0**

This software is available under your choice of the following licenses:

1. **MIT License**
   Recommended when used as part of baserCMS or the official BurgerEditor Plugin,
   both developed and distributed by D-ZERO Co., Ltd.

2. **Apache License 2.0**
   For all other use cases, including standalone, third-party, or commercial use.

**Files:**

- `LICENSE-MIT` - MIT License text
- `LICENSE-APACHE-2.0` - Apache License 2.0 text
- `NOTICE` - Attribution notices (required for Apache 2.0)

For inquiries, contact: system@d-zero.co.jp
