# カスタム拡張の書き方

公式の拡張にない、独自の属性やコマンドを追加するときの実装方法を説明する。実際の実装は、`packages/@burger-editor/custom-element/src/tiptap-extentions/paragraph-with-align.ts`の`ParagraphWithAlign`を参照する。

## 目次

- [既存のノードを拡張する（ParagraphWithAlign）](#既存のノードを拡張するparagraphwithalign)
- [属性のparseHTMLとrenderHTML](#属性のparsehtmlとrenderhtml)
- [既存のノードを同じ名前の拡張で上書きする](#既存のノードを同じ名前の拡張で上書きする)
- [テストの例](#テストの例)
- [見た目に影響する属性のCSS](#見た目に影響する属性のcss)

## 既存のノードを拡張する（ParagraphWithAlign）

```ts
import Paragraph from '@tiptap/extension-paragraph';

declare module '@tiptap/core' {
	interface Commands<ReturnType> {
		paragraphWithAlign: {
			setAlign: (alignment: ParagraphAlignment) => ReturnType;
			unsetAlign: () => ReturnType;
			toggleAlign: (alignment: ParagraphAlignment) => ReturnType;
		};
	}
}

export type ParagraphAlignment = 'start' | 'center' | 'end';

export const ParagraphWithAlign = Paragraph.extend({
	name: 'paragraph', // 既存のノードと同じ名前にして置き換える

	addAttributes() {
		return {
			...this.parent?.(), // 親の属性を引き継ぐ
			'data-bgc-align': {
				default: null,
				parseHTML: (element) => {
					const align = element.dataset.bgcAlign;
					if (align && ['start', 'center', 'end'].includes(align)) {
						return align;
					}
					return null; // 不正な値は無視する
				},
				renderHTML: (attributes) => {
					if (!attributes['data-bgc-align']) {
						return {}; // 値がなければ属性を出力しない
					}
					return { 'data-bgc-align': attributes['data-bgc-align'] };
				},
			},
		};
	},

	addCommands() {
		return {
			setAlign:
				(alignment: ParagraphAlignment) =>
				({ commands }) =>
					commands.updateAttributes('paragraph', { 'data-bgc-align': alignment }),
			unsetAlign:
				() =>
				({ commands }) =>
					commands.resetAttributes('paragraph', 'data-bgc-align'),
			toggleAlign:
				(alignment: ParagraphAlignment) =>
				({ commands, editor }) => {
					if (editor.isActive('paragraph', { 'data-bgc-align': alignment })) {
						return commands.unsetAlign();
					}
					return commands.setAlign(alignment);
				},
		};
	},
});
```

- `declare module '@tiptap/core'`で、コマンドの型を宣言する。宣言しないと、`editor.chain().toggleAlign()`が型エラーになる
- `addAttributes()`では、`...this.parent?.()`で親の属性を引き継ぐ
- 新しいNodeを作成するときは`Node.create()`、新しいMarkを作成するときは`Mark.create()`を使う。同じディレクトリの`note.ts`、`flex-box.ts`、`button-like-link.ts`を参考にする

## 属性のparseHTMLとrenderHTML

| 関数         | 役割                                   | 規則                                                 |
| ------------ | -------------------------------------- | ---------------------------------------------------- |
| `parseHTML`  | DOMから属性値を読み取る                | 許可する値のリストで検証し、不正な値には`null`を返す |
| `renderHTML` | 属性値を、HTMLに出力する属性に変換する | 値が`null`のときは`{}`を返す（属性を出力しない）     |

どちらかがないと、HTMLモードとデザインモードを切り替えたときに属性が失われ、構造の変更として検出される。

```ts
parseHTML: (element) => {
	const value = element.getAttribute('data-custom');
	if (value && ['valid1', 'valid2'].includes(value)) {
		return value;
	}
	return null;
},
```

## 既存のノードを同じ名前の拡張で上書きする

`BgeWysiwygElement`は、`[BgeStarterKit, BgeWysiwygEditorKit, ...BgeWysiwygElement.extensions]`の順に拡張を渡す。`BgeStarterKit`は、リストでのTabキーの割り当てだけを変更した`StarterKit`である（`tiptap-extentions/starter-kit.ts`）。

`StarterKit`の`paragraph`と`ParagraphWithAlign`は両方とも登録され、`@tiptap/core`の`resolveExtensions`が次のように処理する。

1. `addExtensions()`を展開し、1つの配列にする（親の直後に子が並ぶ）
2. `priority`の降順で安定ソートする。`Paragraph.extend()`は親の`priority: 1000`を継承するので、同じ値になり、登録した順序が維持される
3. 同じ名前の拡張があると、`[tiptap warn]: Duplicate extension names found: ['paragraph']. This can lead to issues.`という警告を出力する（このリポジトリでは、想定している警告である）
4. スキーマの構築（`getSchemaByResolvedExtensions`）では、名前をキーにしてノードの定義を作成するので、**ソートした後に後ろにある拡張**が採用される

したがって、`BgeWysiwygEditorKit`に追加すると、`StarterKit`の拡張より後ろになり、上書きできる。`priority`を親より大きくすると前に並び、`StarterKit`の拡張が採用されるので注意する。

## テストの例

`packages/@burger-editor/custom-element/src/bge-wysiwyg-element/index.spec.ts`に追加する。

```ts
test('expectHTML preserves <sup> elements correctly', () => {
	document.body.innerHTML = '<bge-wysiwyg><p>x<sup>2</sup></p></bge-wysiwyg>';
	const element = document.querySelector('bge-wysiwyg') as BgeWysiwygElement;
	expect(element.expectHTML('<p>x<sup>2</sup></p>')).toBe('<p>x<sup>2</sup></p>');
});

test('expectHTML preserves data-bgc-align attribute', () => {
	document.body.innerHTML =
		'<bge-wysiwyg><p data-bgc-align="center">Text</p></bge-wysiwyg>';
	const element = document.querySelector('bge-wysiwyg') as BgeWysiwygElement;
	expect(element.expectHTML('<p data-bgc-align="center">Text</p>')).toBe(
		'<p data-bgc-align="center">Text</p>',
	);
});
```

次の項目をすべてテストする。

- 要素と属性が、`expectHTML`で保持される
- 不正な属性値が除去される（既存の`expectHTML ignores invalid data-bgc-align values`を参照）
- その要素を含むHTMLで、デザインモードに切り替えられる（`hasStructureChange`が`true`にならない。既存の`should allow switching to Wysiwyg mode when data-bgc-align attributes exist`を参照）

## 見た目に影響する属性のCSS

- WYSIWYGの内容に共通して使う属性：`packages/@burger-editor/blocks/src/general.css`

  ```css
  :where([data-bgc-align]) {
  	&[data-bgc-align='start'] {
  		text-align: start;
  	}
  	&[data-bgc-align='center'] {
  		text-align: center;
  	}
  	&[data-bgc-align='end'] {
  		text-align: end;
  	}
  }
  ```

- 特定のアイテムだけで使う属性：そのアイテムのディレクトリの`style.css`

`@burger-editor/css`は、ビルド時に`blocks`の`general.css`と各アイテムの`style.css`を統合するので、`blocks`に書けば反映される。
