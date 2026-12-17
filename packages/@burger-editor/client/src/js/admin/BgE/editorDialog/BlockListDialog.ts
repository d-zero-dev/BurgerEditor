import * as BgE from '../../BgE.js';
import BurgerBlock from '../BurgerBlock.js';

import EditorDialog from './EditorDialog.js';

/**
 * ブロック追加時のブロック種類選択ダイアログ。
 * sessionStorage にコピー済みブロックがあれば「ペースト」選択肢も動的に追加する。
 */
export default class BlockListDialog extends EditorDialog {
	/**
	 * コンストラクタ
	 * @param el 編集ダイアログの要素
	 */
	constructor(el: HTMLElement | null) {
		super(el, {
			buttons: {
				// 「キャンセル」ボタンを押すと closeメソッドが発火
				close: 'キャンセル',
			},
		});
		// ブロック追加
		this.el.addEventListener('click', (event) => {
			const item = (event.target as Element | null)?.closest<HTMLElement>(
				'li[data-bge-block], li[data-bge-specific-block]',
			);
			if (!item || !this.el.contains(item)) {
				return;
			}
			event.preventDefault();
			event.stopPropagation();
			if (item.dataset.bgeSpecificBlock === 'copy') {
				const template = document.createElement('template');
				template.innerHTML = BgE.getCopiedBlock() ?? '';
				const element = template.content.firstElementChild;
				if (element instanceof HTMLElement) {
					this.addBlock(new BurgerBlock(element));
				}
			} else if (item.dataset.bgeBlock) {
				const block = new BurgerBlock(item.dataset.bgeBlock);
				const message = block.isDisable();
				if (message) {
					alert(message);
					return;
				}
				this.addBlock(block);
			}
			this.close();
		});
	}

	/**
	 * ブロックを追加する
	 * @param blockName ブロックの名前
	 * @param block
	 */
	addBlock(block: BurgerBlock): void {
		void BgE.insertionPoint.insert(block);
	}

	/**
	 * 編集ダイアログを閉じた時の処理
	 * @override
	 */
	protected override _close() {
		this.el.querySelector('.bge-copied-block')?.remove();
		if (!BgE.editorStatus.isProcessed) {
			BgE.save();
		}
	}

	/**
	 * 編集ダイアログを開いた時の処理
	 * @override
	 */
	protected override _open(): boolean {
		if (!BgE.getCopiedBlock()) {
			return true;
		}
		this.el.querySelector('.bg-blocks')?.insertAdjacentHTML(
			'afterbegin',
			`
			<dl class="bge-copied-block">
				<dt>クリップボード</dt>
				<dd>
					<ul>
						<li data-bge-specific-block="copy">
							<figure>
								<div class="bge-block-icon"></div>
								<figcaption>ペースト</figcaption>
							</figure>
						</li>
					</ul>
				</dd>
			</dl>
		`,
		);
		return false;
	}
}
