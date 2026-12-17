import type TypeEditorDialog from '../editorDialog/TypeEditorDialog.js';

import * as BgE from '../../BgE.js';
import BurgerType from '../BurgerType.js';

import EditorComponent from './EditorComponent.js';

/**
 * マルチフィールドの選択済みアイテム一覧を管理・表示する要素
 */
export default class MultiFieldSelection extends EditorComponent {
	#listItemTemplate: Element | null;
	#listRoot: Element | null;

	/**
	 * コンストラクタ
	 * @param el コンポーネントの要素
	 * @param module コンポーネントが使用されるタイプモジュール
	 * @param editorDialog
	 */
	constructor(el: HTMLElement, editorDialog: TypeEditorDialog) {
		super(el, editorDialog);
		BgE.componentObserver.on('bge-multi-field-add', this.#add, this);
		this.#listRoot = this.node.querySelector('[data-bge-list]');
		this.#listItemTemplate =
			(this.#listRoot?.firstElementChild?.cloneNode(true) as Element | undefined) ?? null;
	}

	#add(data: BgE.IBurgerTypeContentData) {
		if (!this.#listItemTemplate || !this.#listRoot) {
			return;
		}
		const item = this.#listItemTemplate.cloneNode(true) as Element;
		for (const [name, datum] of Object.entries(data)) {
			for (const input of item.querySelectorAll<HTMLInputElement>('[name]')) {
				if (input.name === `bge-${name}`) input.value = String(datum);
			}
			const view = [...item.querySelectorAll<HTMLElement>('[data-bge]')].find((element) =>
				element.dataset.bge?.includes(name),
			);
			if (view) {
				BurgerType.datumToElement(name, String(datum), view);
			}
		}
		this.#listRoot.append(item);
	}
}
