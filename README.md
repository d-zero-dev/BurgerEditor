# BurgerEditor (v3)

[![Test](https://github.com/d-zero-dev/BurgerEditor/actions/workflows/test.yml/badge.svg)](https://github.com/d-zero-dev/BurgerEditor/actions/workflows/test.yml)

BurgerEditor は baserCMS 向けのブロックエディタです。この`v3`ブランチは 3.x 系の保守ライン（脆弱性修正と不具合修正のみ）のモノレポで、v4 系の開発とは独立しています。サポート期間と脆弱性の報告先は[SECURITY.md](https://github.com/d-zero-dev/BurgerEditor/blob/dev/SECURITY.md)を参照してください。

## パッケージ

BurgerEditor で作ったコンテンツを公開ページで表示するには、`@burger-editor/css`と`@burger-editor/runtime`を読み込みます。サイトの CSS との優先順位（リセット CSS やルートの文字サイズの影響）は`@burger-editor/css`の README に書いてあります。

| パッケージ                                                               | 内容                                                                                               |
| ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| [`@burger-editor/css`](./packages/@burger-editor/css/)                   | 公開ページのスタイル（`bge_style_default.css`）と、コンテンツスタイルのサンプル（`bge_style.css`） |
| [`@burger-editor/runtime`](./packages/@burger-editor/runtime/)           | 公開ページのスクリプト（`bge_functions.min.js`）                                                   |
| [`@burger-editor/client`](./packages/@burger-editor/client/)             | 編集画面                                                                                           |
| [`@burger-editor/frozen-patty`](./packages/@burger-editor/frozen-patty/) | HTML と JSON の相互変換                                                                            |

## License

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
