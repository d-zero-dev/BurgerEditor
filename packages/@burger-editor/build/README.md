# `@burger-editor/build`

公開ページで動く BurgerEditor のランタイムを、`burgereditor.config.*`から組み立てる Vite と esbuild のプラグイン。設定の`itemOptions.carousel.patterns`にあるパターンのモジュールを静的に import し、パターンを登録して、document を初期化するコードを生成する。エディタが選べるパターンと、公開ページで動くパターンが、同じ設定から決まる。

## Installation

```sh
yarn add -D @burger-editor/build
```

`@burger-editor/runtime`は依存として一緒にインストールされ、生成したコードはそれを使う。プラグインを使うビルドツール（`vite`か`esbuild`）は、プロジェクトに入っているものを使う。

## Usage

公開ページのエントリーで、生成されるモジュールを 1 回 import する。

```ts
// 公開ページのエントリー（例: src/main.ts）
import 'virtual:burger-editor/runtime';
```

TypeScript では、`@burger-editor/build/client`の型を読み込む（`tsconfig.json`の`compilerOptions.types`に足すか、`/// <reference types="@burger-editor/build/client" />`を書く）。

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

| オプション   | 値                                                                                                                    | 既定値                                                                                               |
| ------------ | --------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `configPath` | 設定ファイルのパス（`@burger-editor/file-io`の`resolveConfig()`の`configPath`と同じ。相対パスは作業ディレクトリから） | 環境変数`BGE_CONFIG`、無ければビルドのルート（Vite の`root`、esbuild の`absWorkingDir`）から上へ探す |

## 生成するコード

- `patterns`を省略した設定では、組み込みのパターンをすべて、それぞれのモジュールから import する（現在の組み込みは`native`だけ）。`patterns`を書いた設定では、書いたパターンだけを import する
- 文字列の`module`は、そのまま import する。`./`か`../`で始まるもの（区切りは`/`。Windows でも`\`は使わない）は、設定ファイルのディレクトリから解決する。パッケージ名とエイリアスは、ビルドツールの解決に従う
- パターンのモジュールから`@burger-editor/runtime`（`@burger-editor/runtime/carousel/native`など）を import するときは、`@burger-editor/runtime`をプロジェクトの依存にも入れる。生成したコードとパターンのモジュールが同じ`@burger-editor/runtime`に解決されれば、バンドルに入るランタイムは 1 つになる
- document の読み込み中なら`DOMContentLoaded`で、読み込み後ならすぐに`initBurgerEditorRuntime()`を呼ぶ。それまで`getRuntimes()`は空の配列を返す。自動の初期化を止めるオプションは無い（ページで別に`initBurgerEditorRuntime()`を呼ぶと、同じ範囲を 2 つのランタイムが管理することになり、後から呼んだほうが例外を投げる）
- 画像のポップアップは、`@burger-editor/runtime`の既定の設定で初期化し、プラグインのオプションでは変えられない。ポップアップの設定（`imageModal`）を変えるときは、プラグインを使わずに`initBurgerEditorRuntime()`を呼ぶ
- 公開ページでは、ランタイムが、アイテムの中に後から入った新しいブロック構造を取り除く（[アイテムに入ったブロック構造](../runtime/README.md#アイテムに入ったブロック構造)）。プラグインのオプションでは止められない

次の設定は、ビルドのエラーになる。

- 解決できない`module`
- 関数の`module`（静的に import できない。関数を使うときは、プラグインを使わずに`initBurgerEditorRuntime()`へ渡す）
- 組み込みのパターンと同じ名前に`module`を付けて、`override: true`が無いもの
- 組み込みでない名前で`module`が無いもの、エディタが受け付けない`patterns`（`@burger-editor/file-io`の`resolveConfig()`と同じ検査）

### 設定の変更

開発サーバーや watch（Vite・esbuild）の実行中に設定ファイルを変えると、モジュールを生成し直す。設定のエラーでビルドが失敗した後も、設定ファイルと、解決できなかった相対パスのモジュールを監視し続けるので、直せばビルドし直す。生成したモジュールはホットアップデートを受け付けないので、Vite の開発サーバーはページ全体を再読み込みする。

次のものは読み直さないので、開発サーバーや watch を起動し直す。

- 設定ファイルから import した別のファイル
- 起動したときに無かった設定ファイル（後から作った設定ファイル）

### ほかのビルドツール

ルートのエントリーの`generateRuntimeEntry(itemOptions, configDir)`が、プラグインと同じコードを生成する。返り値の`imports`の`from: 'build'`はこのパッケージの場所から、`from: 'config'`は設定ファイルから解決する。設定は`@burger-editor/file-io`の`resolveConfig()`で読むので、`@burger-editor/file-io`もプロジェクトの依存に入れる。

```ts
import { generateRuntimeEntry, resolveBuildImport } from '@burger-editor/build';
import { resolveConfig } from '@burger-editor/file-io';
import path from 'node:path';

const { config, configPath } = await resolveConfig();
const configDir = configPath ? path.dirname(configPath) : process.cwd();
const { code, imports } = generateRuntimeEntry(config.itemOptions, configDir);

for (const { specifier, from } of imports) {
	// from: 'build' は、このパッケージが依存する @burger-editor/runtime の file: URL にする。
	// from: 'config' の相対パスは絶対パスになっている。それ以外はビルドツールで解決する
	const resolved = from === 'build' ? resolveBuildImport(specifier) : specifier;
}
```

## ライセンス

MIT OR Apache-2.0
