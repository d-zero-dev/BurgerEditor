# ブラウザサポート

`@burger-editor/css`が公開ページで使う CSS の機能と、その Baseline（2026-12 時点。最新は各リンク先の web-features を参照）、未対応のブラウザでの見え方。

BurgerEditor は対象ブラウザを宣言せず、サイトが決める。ここに書くのは、機能ごとの Baseline と、CSS の仕様（未対応の宣言・ルールは無効になる）から導いた挙動で、各ブラウザで動かして確かめた結果ではない。**Baseline Widely available は「すべてのバージョンで動く」という意味ではない**。サイトが古いバージョンを対象にするときは、先に実際の見え方を確認する。

画像のポップアップなど、JavaScript の機能は[`@burger-editor/runtime`のブラウザサポート](../../runtime/README.md#ブラウザサポート)を参照。管理画面だけで使う CSS（`interestfor`・`popover="hint"`・CSS Anchor Positioning など）は、公開ページには含まれない。

## 使う機能

| 機能                                                                                                                                         | 使う場所                                          | Baseline                           | 未対応のブラウザでの見え方                                                                                                  |
| -------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- | ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| [コンテナサイズクエリ](https://web-platform-dx.github.io/web-features-explorer/features/container-queries/)（`container-type: inline-size`） | ブロックと画像の幅の基準                          | Widely available                   | `container-type`の宣言が無効になる。`cqi`を使う宣言（画像の`max-inline-size`など）は、`cqi`も未対応なら無効になる           |
| `cqi`（コンテナの単位）                                                                                                                      | 画像・カルーセルのスライドの幅                    | コンテナサイズクエリと同じ         | `cqi`を使う宣言が無効になり、幅の上限が効かない。`cqi`の対応状況はコンテナサイズクエリと別に確認する                        |
| [`:has()`](https://web-platform-dx.github.io/web-features-explorer/features/has/)                                                            | グループ内のアイテム数によるレイアウト（2〜8 個） | Widely available                   | `:has()`を含むルールが丸ごと無効になり、`--item-count`が設定されない（アイテム数に応じたグループのレイアウトにならない）    |
| [サブグリッド](https://web-platform-dx.github.io/web-features-explorer/features/subgrid/)                                                    | グリッドのアイテムの行の整列                      | Widely available                   | `subgrid`を指定した宣言が無効になり、アイテムの行が親のグリッドにそろわない                                                 |
| [CSS ネスト](https://web-platform-dx.github.io/web-features-explorer/features/nesting/)                                                      | 配布する CSS のすべて                             | Widely available                   | ネストして書いたルールが無効になる。ネストしているルールの範囲は、配布する CSS で確認する                                   |
| [動的ビューポート単位](https://web-platform-dx.github.io/web-features-explorer/features/viewport-unit-variants/)（`dvi`）                    | `full`幅の指定（`--bge-options-max-width--full`） | Widely available                   | `--bge-options-max-width--full`を参照する`max-width`が、計算の時点で無効になる                                              |
| `@property`                                                                                                                                  | カルーセルのスライドの幅・ドットの大きさの型付け  | Newly available（2024）            | カルーセルの項を参照（[`carousel.md`](./carousel.md#必要なブラウザ機能)）                                                   |
| `::scroll-button()`/`::scroll-marker`/`:target-current`                                                                                      | カルーセルの矢印とドット                          | Baseline ではない（Chromium のみ） | 矢印とドットは描画されず、スクロールバーと横スクロールで切り替える（[`carousel.md`](./carousel.md#矢印とドットの表示方法)） |

## 古いブラウザを対象にするとき

JavaScript の polyfill では補えない機能なので、CSS の側で対応を決める。

1. **先に、実際の見え方を確認する**。上の「未対応のブラウザでの見え方」のとおりに崩れるか、サイトの対象ブラウザで確かめる。崩れ方がサイトの許容範囲なら、対応は要らない
2. **ビルド時に変換する**。CSS ネストは、PostCSS などで展開してから配信できる（`@import '@burger-editor/css'`をバンドラーが統合する段階で行う）。`:has()`・サブグリッド・コンテナサイズクエリ・`cqi`は変換できない
3. **フォールバックを足す**。プロジェクトの CSS に、`@supports`で囲んだ代わりのルールを書く。たとえば`cqi`の代わりに`%`を指定する。プロジェクトの CSS が本パッケージの CSS を上書きする方法は、[`README.md`](../README.md)の「仕組み」を参照
4. **対象外にする**。レイアウトが崩れるブラウザは対象にしない、という方針もある。その場合でも、閲覧者が内容を読めるかは確認する
