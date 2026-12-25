import type { Editor } from '@tiptap/core';
import type { ResolvedPos } from '@tiptap/pm/model';

import StarterKit from '@tiptap/starter-kit';

/**
 * 位置から見て最も内側のリスト項目の深さ（`$pos.node(depth)` が `listItem`）。
 * リスト項目の中でなければ 0
 * @param $pos
 */
function getInnermostListItemDepth($pos: ResolvedPos): number {
	for (let d = $pos.depth; d > 0; d--) {
		if ($pos.node(d).type.name === 'listItem') {
			return d;
		}
	}
	return 0;
}

/**
 * カーソル（または選択の端）がリスト項目の中にあるか
 * @param editor
 */
function isInListItem(editor: Editor): boolean {
	return getInnermostListItemDepth(editor.state.selection.$from) > 0;
}

/**
 * 位置の最も内側のリスト項目が、別のリスト項目の中のリストにあるか（入れ子の項目か）。
 * `li > blockquote > ul > li` のように、リストの親が `listItem` でない構造の項目は、
 * リストの外へ出てしまうので入れ子とは数えない
 * @param $pos
 */
function isNestedListItem($pos: ResolvedPos): boolean {
	const depth = getInnermostListItemDepth($pos);
	return depth >= 2 && $pos.node(depth - 2).type.name === 'listItem';
}

/**
 * 字下げできるか。リストの外では、`can()` の空実行をせずに false を返す
 * （ツールバーの状態をトランザクションごとに計算するため）
 * @param editor
 * @example
 * canIndentListItem(editor); // 2 つ目以降の項目にカーソルがあれば true
 */
export function canIndentListItem(editor: Editor): boolean {
	return isInListItem(editor) && editor.can().sinkListItem('listItem');
}

/**
 * 字上げできるか。選択の両端がどちらも入れ子の項目にあるときだけ true。最上位の項目は
 * リストの外へ出さない（出すと本文の構造が黙って変わるため。リストを外すのは箇条書き
 * のボタンで行う）。端が最上位の項目にかかる選択は、字上げするとその項目がリストの
 * 外に出るので false にする
 * @param editor
 * @example
 * canOutdentListItem(editor); // 入れ子の項目にカーソルがあれば true
 */
export function canOutdentListItem(editor: Editor): boolean {
	const { $from, $to } = editor.state.selection;
	return (
		isNestedListItem($from) &&
		isNestedListItem($to) &&
		editor.can().liftListItem('listItem')
	);
}

/**
 * キー割り当てから、指定したキーを除いたものを返す
 * @param shortcuts
 * @param keys
 */
function omitShortcuts<T extends Record<string, unknown>>(
	shortcuts: T,
	keys: readonly string[],
): Partial<T> {
	return Object.fromEntries(
		Object.entries(shortcuts).filter(([key]) => !keys.includes(key)),
	) as Partial<T>;
}

/**
 * `StarterKit` のうち、リストが Tab / Shift+Tab を奪う割り当てだけを差し替えたもの。
 *
 * 既定のリスト項目は Tab で字下げ、Shift+Tab で字上げ（最上位ではリストの外へ）し、
 * `ListKeymap` も段落の先頭の Tab で直前のリストへ取り込む。フォーカスを前後の
 * 操作部品へ移すつもりの Tab / Shift+Tab が本文を書き換えてしまうので、どちらも
 * 外して、リストの中の Tab を常にフォーカスの移動にする。キーボードだけで操作する
 * 利用者が、エディタの中に取り残されないようにするため:
 * https://www.w3.org/WAI/WCAG22/Understanding/no-keyboard-trap.html
 * 表のセルの中の Tab（次のセルへ移る）は対象外で、`@tiptap/extension-table` の既定のまま。
 * 字下げ・字上げは `Mod-]` / `Mod-[` とツールバーのボタンで行う。
 *
 * 公開パッケージの依存を増やさないため、`@tiptap/extension-list` からは取り込まず、
 * `StarterKit` が組み立てた拡張を `extend()` で差し替える。Backspace / Delete や
 * Enter の割り当ては既定のまま残す。
 *
 * 差し替える拡張を `listItem` / `listKeymap` という名前で探すので、TipTap の更新で
 * 名前や割り当てが変わると、差し替えが黙って効かなくなる（Tab が字下げに戻る）。
 * 追うときの手がかりは、`@tiptap/extension-list` の `listItem`（`Tab` / `Shift-Tab` /
 * `sinkListItem` / `liftListItem`）と `listKeymap`（`Tab`）。効いていることは
 * `index.list-keyboard.spec.ts` が確かめる。
 * @example
 * new Editor({ extensions: [BgeStarterKit.configure({ link: { HTMLAttributes: {} } })] });
 */
export const BgeStarterKit = StarterKit.extend({
	addExtensions() {
		const extensions = this.parent?.();
		if (!extensions) {
			throw new Error('StarterKit did not provide its extensions');
		}
		const replaced = new Set<string>();
		const result = extensions.map((extension) => {
			if (extension.name === 'listItem') {
				replaced.add(extension.name);
				return extension.extend({
					addKeyboardShortcuts() {
						return {
							...omitShortcuts(this.parent?.() ?? {}, ['Tab', 'Shift-Tab']),
							// リストの中では、字下げ・字上げできなくても処理済みにする。ブラウザの
							// 履歴操作（Cmd+[ / Cmd+]）に渡すと、押し間違いでページが戻るため。
							// リストの外では何もせず、ブラウザの操作に任せる
							'Mod-]': ({ editor }) => {
								if (!isInListItem(editor)) {
									return false;
								}
								editor.commands.sinkListItem(this.name);
								return true;
							},
							'Mod-[': ({ editor }) => {
								if (!isInListItem(editor)) {
									return false;
								}
								if (canOutdentListItem(editor)) {
									editor.commands.liftListItem(this.name);
								}
								return true;
							},
						};
					},
				});
			}
			if (extension.name === 'listKeymap') {
				replaced.add(extension.name);
				return extension.extend({
					addKeyboardShortcuts() {
						return omitShortcuts(this.parent?.() ?? {}, ['Tab']);
					},
				});
			}
			return extension;
		});
		// 名前が変わって差し替えが空振りすると、Tab が黙って字下げに戻るので、構築時に落とす
		for (const name of ['listItem', 'listKeymap']) {
			if (!replaced.has(name)) {
				throw new Error(`StarterKit does not provide the "${name}" extension`);
			}
		}
		return result;
	},
});
