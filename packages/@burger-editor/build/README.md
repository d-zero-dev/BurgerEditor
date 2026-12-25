# `@burger-editor/build`

公開ページで動作するBurgerEditorのランタイムを、`burgereditor.config.*`からビルドするための、Viteとesbuildのプラグイン。設定の`itemOptions.carousel.patterns`にあるパターンのモジュールを静的にインポートし、パターンを登録して、documentを初期化するコードを生成する。エディタで選べるパターンと、公開ページで動作するパターンは、同じ設定で決まる。設定の項目と、独自のパターンの書き方は、[`@burger-editor/runtime`の`docs/carousel-patterns.md`](../runtime/docs/carousel-patterns.md)を参照。

## インストール

```sh
yarn add -D @burger-editor/build
```

`@burger-editor/runtime`は、依存関係として一緒にインストールされる。生成されるコードは、この`@burger-editor/runtime`を使う。ビルドツール（`vite`か`esbuild`）は、プロジェクトにインストールされているものを使う。

## 使い方

公開ページのエントリーポイントで、生成されるモジュールを1回インポートする。

```ts
// 公開ページのエントリーポイント（例：src/main.ts）
import 'virtual:burger-editor/runtime';
```

TypeScriptでは、`@burger-editor/build/client`の型を読み込む。`tsconfig.json`の`compilerOptions.types`に追加するか、`/// <reference types="@burger-editor/build/client" />`を書く。

### Vite

```ts
// vite.config.ts
import { burgerEditor } from '@burger-editor/build/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [burgerEditor()],
});
```

### esbuild

```ts
import { burgerEditor } from '@burger-editor/build/esbuild';
import { build } from 'esbuild';

await build({
	entryPoints: ['src/main.ts'],
	bundle: true,
	outdir: 'dist',
	plugins: [burgerEditor()],
});
```

### オプション

| オプション   | 値                                                                                                                                  | デフォルト値                                                                                                                       |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `configPath` | 設定ファイルのパス。相対パスは、作業ディレクトリを基準に解決する（`@burger-editor/file-io`の`resolveConfig()`の`configPath`と同じ） | 環境変数`BGE_CONFIG`の値。ない場合は、ビルドのルート（Viteの`root`、esbuildの`absWorkingDir`）から上位のディレクトリへ順に検索する |

## 生成するコード

- 設定の`patterns`を省略した場合は、組み込みのパターンをすべて、それぞれのモジュールからインポートする（[組み込みのパターンの一覧](../runtime/docs/carousel-patterns.md#組み込みのパターン)を参照）。`patterns`を指定した場合は、指定したパターンだけをインポートする
- 文字列の`module`は、そのままインポートする。`./`か`../`で始まるものは、設定ファイルのディレクトリを基準に解決する（区切り文字は`/`。Windowsでも`\`は使わない）。パッケージ名とエイリアスは、ビルドツールが解決する
- documentの読み込み中なら`DOMContentLoaded`で、読み込み後ならすぐに`initBurgerEditorRuntime()`を呼び出す。それまで、`getRuntimes()`は空の配列を返す
- 自動初期化を無効にするオプションはない。ページで別に`initBurgerEditorRuntime()`を呼び出すと、同じ範囲を2つのランタイムが管理することになるので、後から呼び出したほうが例外をスローする
- 画像のポップアップは、`@burger-editor/runtime`のデフォルトの設定で初期化する。プラグインのオプションでは変更できない。ポップアップの設定（`imageModal`）を変更するときは、プラグインを使わずに`initBurgerEditorRuntime()`を呼び出す
- 公開ページでは、ランタイムが、アイテムの中に後から追加された新しいブロック構造を削除する（[アイテムの中に追加されたブロック構造](../runtime/README.md#アイテムの中に追加されたブロック構造)を参照）。プラグインのオプションでは無効にできない

パターンのモジュールから`@burger-editor/runtime`（`@burger-editor/runtime/carousel/native`など）をインポートするときは、`@burger-editor/runtime`をプロジェクトの依存関係にも追加する。生成されたコードとパターンのモジュールが、同じ`@burger-editor/runtime`に解決されれば、バンドルに含まれるランタイムは1つになる。

設定が次のいずれかに当てはまると、ビルドはエラーになる。

- `module`を解決できない
- `module`に関数を指定している。関数は静的にインポートできない。関数を使うときは、プラグインを使わずに`initBurgerEditorRuntime()`に渡す
- 組み込みのパターンと同じ名前に`module`を指定し、`override: true`を指定していない
- 組み込みにない名前で、`module`を指定していない
- エディタで使えない`patterns`を指定している（`@burger-editor/file-io`の`resolveConfig()`と同じ検査）

### 設定の変更

開発サーバーやウォッチモード（Vite・esbuild）の実行中に設定ファイルを変更すると、モジュールを再生成する。生成されたモジュールはホットアップデートに対応していないので、Viteの開発サーバーは、ページ全体を再読み込みする。

設定のエラーでビルドが失敗した後も、設定ファイルと、解決できなかった相対パスのモジュールを監視し続ける。設定やモジュールを修正すると、再ビルドする。

次のものは再読み込みされないので、開発サーバーやウォッチモードを再起動する。

- 設定ファイルからインポートした別のファイル
- 起動時に存在しなかった設定ファイル（後から作成した設定ファイル）

### ほかのビルドツール

Viteとesbuild以外のビルドツールでは、`@burger-editor/build`の`generateRuntimeEntry(itemOptions, configDir)`を使う。プラグインと同じコードを生成する。

戻り値の`imports`は、`from`の値によって、モジュールを解決する基準が異なる。`from: 'build'`はこのパッケージの場所から、`from: 'config'`は設定ファイルから解決する。

設定は`@burger-editor/file-io`の`resolveConfig()`で読み込むので、`@burger-editor/file-io`もプロジェクトの依存関係に追加する。

```ts
import { generateRuntimeEntry, resolveBuildImport } from '@burger-editor/build';
import { resolveConfig } from '@burger-editor/file-io';
import path from 'node:path';

const { config, configPath } = await resolveConfig();
const configDir = configPath ? path.dirname(configPath) : process.cwd();
const { code, imports } = generateRuntimeEntry(config.itemOptions, configDir);

for (const { specifier, from } of imports) {
	// fromが'build'のものは、このパッケージが依存する@burger-editor/runtimeのURL（file://）に変換する。
	// fromが'config'のもののうち、相対パスは絶対パスに変換されている。それ以外はビルドツールで解決する
	const resolved = from === 'build' ? resolveBuildImport(specifier) : specifier;
}
```

## ライセンス

MIT OR Apache-2.0
