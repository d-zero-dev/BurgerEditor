# 仮想ファイルツリー（Virtual File Tree）の導入ガイド

仮想ファイルツリーは、`documentRoot`にあるファイルの名前を`<id>.html`のようなIDのままにして、編集画面ではFront Matterの値から生成したツリーを表示する機能である。外部のCMSやヘッドレスCMSとの連携に使う。デフォルトでは無効である。

この文書では、導入するかどうかの判断、導入の準備、元に戻す方法を説明する。設定とパスの形式のリファレンスは、[READMEの「仮想ファイルツリー」](../README.md#仮想ファイルツリー)を参照。

## 使う場合

次のすべてに当てはまるプロジェクトで使う。

- 外部のシステム（CMS・独自のファイルサーバー・エクスポート処理など）が、名前から内容が分からないID（`<id>.html`）でファイルを管理していて、その名前を変えられない
- 編集者には、「aboutページ」「会社情報/沿革」のような分かりやすいパスでファイルを見せたい
- 各ファイルのFront Matterに、論理パスを書くフィールドを用意できる（デフォルトは`path`で、変更できる）

## 使わない場合

次のいずれかに当てはまるプロジェクトでは使わない。`virtualTree.enabled`は、`false`（デフォルト値）のままにする。

- すでにディレクトリの構造でHTMLを整理していて（`pages/about/index.html`など）、切り替える必要がない
- ファイル名から内容が分かり（`about.html`や`company.html`など）、運用に問題がない
- 同じ論理パスを複数のファイルに付けたい。または、論理パスがファイルの間で重複する可能性がある
- 編集者にIDを意識させたくない（仮想ファイルツリーでは、新規作成のダイアログでIDの入力が必須である）

## 前提条件

仮想ファイルツリーを有効にしてサーバーを起動するには、`documentRoot`の直下にあるすべての`*.html`が、次の条件を満たす必要がある。満たさないファイルが1つでもあると、起動に失敗する。

1. Front Matter（`---`で囲んだYAMLのブロック）がある
2. Front Matterの、`pathKey`で指定したキー（デフォルトは`path`）に、空でない文字列が書かれている
   - 先頭の`/`は取り除かれる。`path: foo.html`と`path: /foo.html`は、同じ論理パスになる
   - 先頭に`/`が2つ以上続く場合（`//foo.html`や`///foo.html`など）も、すべて取り除かれる
   - 先頭の`/`を取り除くと空文字列になる値（`'/'`や`'////'`など）は使えない
3. そのキーの値が、プロジェクトの中で重複していない

例：

```html
---
path: company/about.html
title: 会社概要
---

<div class="my-editor">…</div>
```

## 導入の手順

### 手順1：プロジェクトの状態を確認する

```bash
# documentRootの直下にあるHTMLの数を数える
find <documentRoot> -maxdepth 1 -name '*.html' | wc -l

# Front Matterがないファイルを表示する
for f in <documentRoot>/*.html; do
    head -1 "$f" | grep -q '^---$' || echo "no frontmatter: $f"
done
```

### 手順2：設定を有効にする

`burgereditor.config.js`に、次の設定を追加する。

```js
export default {
	// ...既存の設定...
	virtualTree: {
		enabled: true,
		pathKey: 'path', // プロジェクトで使うキーの名前
	},
};
```

### 手順3：起動する

```bash
npx bge
```

成功すると、ブラウザのツリーに、ページが論理パスで表示される。失敗したときは、「[起動に失敗したときのメッセージと対処](#起動に失敗したときのメッセージと対処)」を参照。

### 元に戻すとき

`virtualTree.enabled`を`false`に戻して再起動すると、いつでも元の動作に戻せる。仮想ファイルツリーを有効にしても、ディスク上のファイルは変更されないためである。元に戻した後のツリーには、ディスク上のディレクトリの構造が、IDのファイル名のまま表示される。

## 起動に失敗したときのメッセージと対処

起動時の検査に失敗すると、標準エラー出力にメッセージを表示し、終了コード1で終了する。スタックトレースは表示しない。PM2やsystemdなどのプロセスマネージャーは、終了コードで失敗を判定できる。

### 論理パスが重複している

複数のファイルに、同じ論理パスが書かれている。重複した論理パスと、それを指定しているファイルの一覧が表示される。

```
Conflicting logical paths in virtual tree:
  - "about.html" claimed by: 1.html, 2.html

Fix the conflicting front matter "path" values in the listed files and retry.
```

一覧にあるファイルのうち、1つは`path`をそのままにし、ほかのファイルの`path`を別の値に書き換えてから、起動し直す。

### Front Matterに論理パスが正しく書かれていない

最初に見つかった、問題のあるファイルについて、次の形式のメッセージが表示される。`path`の部分は`pathKey`で指定したキーの名前に、`1.html`の部分はファイル名になる。

```
Failed to load virtualTree resolver state:
  Front matter "path" missing in 1.html
```

2行目は、原因によって次のように変わる。

| メッセージ（2行目）                                                     | 原因                                                      |
| ----------------------------------------------------------------------- | --------------------------------------------------------- |
| `Front matter "path" missing in 1.html`                                 | Front Matterがないか、`pathKey`で指定したキーがない       |
| `Front matter "path" is not a string (got number) in 1.html`            | 値が文字列でない（`got`の後に、実際の型が表示される）     |
| `Front matter "path" is an empty string in 1.html`                      | 値が空文字列である                                        |
| `Front matter "path" normalizes to empty string in 1.html`              | 値が`'/'`や`'///'`のように、先頭の`/`を取り除くと空になる |
| `Front matter is JavaScript (---js), which is not supported, in 1.html` | Front Matterが、`---js`で始まるJavaScriptで書かれている   |

ファイルを開いて、Front Matterを追加または修正してから、起動し直す。

```html
---
path: some/logical/path.html
---
```

## 編集APIが返すエラー

ページの新規作成（`POST /api/content/create`）と保存（`POST /api/content`）は、正しくない入力をエラーで拒否する。主なエラーは次のとおりである。

### IDがすでに使われている（409）

```
File ID "10.html" is already in use (currently mapped to "company/about.html").
```

新規作成で指定したID（`.html`が付いていなければ、自動的に追加される）が、すでに別の論理パスで登録されている。メッセージのかっこの中に、既存のファイルの論理パスが表示される。

新規作成のダイアログで、重複しないIDを入力し直す。

### 論理パスが空になる（400）

```
Logical path normalizes to empty string: "/"
```

送信した`path`か`frontMatter[pathKey]`が、`'/'`や`'///'`のように、先頭の`/`を取り除くと空文字列になる。

パスにファイル名を含める。たとえば、`'/about.html'`は`'about.html'`として登録される。

### IDに使えない文字が含まれている（400）

```
id must not contain path separators, NUL bytes, or be "." / ".." / a dotfile
```

次の文字列は、IDとして使えない。

- パスの区切り文字（`/`と`\`）を含む文字列
- NUL文字（`\0`）を含む文字列
- `.`と`..`
- `.`で始まる文字列（ドットファイル）

そのほかの文字は使える。ただし、ファイル名としての安全性を考えて、英数字・アンダースコア・ハイフン・ドット（先頭以外）だけにするとよい。

### 論理パスに`..`・`.`・NUL文字が含まれている（400）

```
logical path must not contain "." or ".." segments or NUL bytes
```

`..`と`.`のセグメントは、どの位置にあっても使えない（`../foo.html`、`foo/../bar.html`、`./foo.html`、`foo/./bar.html`など）。NUL文字も使えない。`frontMatter[pathKey]`で送信した場合は、メッセージの先頭に`Front matter "path" `が付く。

拒否するのは、編集画面から開けないファイルができるのを防ぐためである。論理パスはファイルシステムのパスとして使わないので、`documentRoot`の外に書き込まれることはない。しかし、`..`や`.`を含むパスのページは、次の理由で、編集画面から二度と開けなくなる（[PR #758](https://github.com/d-zero-dev/BurgerEditor/pull/758)）。

1. サーバーは、ページを`../foo.html`という論理パスで登録する
2. ブラウザは、`<a href="/../foo.html">`がクリックされると、URLを`/foo.html`に正規化する
3. サーバーには`foo.html`という論理パスの登録がないので、ファイルが保存されていても見つからない

パスから`..`と`.`のセグメントを取り除き、ファイル名を含む通常の論理パス（`company/about.html`など）に書き換える。

この検査は、APIの入力だけに適用される。ディスク上のFront Matterに`..`や`.`のセグメントを含む論理パスがすでに書かれていても、起動時には検査されない。そのページは編集画面から開けないので、Front Matterを直接修正してから再起動する。

## 参考リンク

- [READMEの「仮想ファイルツリー」](../README.md#仮想ファイルツリー)：設定とパスの形式のリファレンス
- [js-yaml](https://github.com/nodeca/js-yaml)：YAML（1.2）の読み書きに使っているライブラリ
