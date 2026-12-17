import * as BgE from '../BgE.js';

import BurgerEditorElement from './BurgerEditorElement.js';

/**
 * ブロックホバー時に表示されるフローティング操作メニュー。
 * 移動・挿入・コピー・削除・設定の各操作ボタンを提供する。
 * iframe 内の ContentArea に配置され、ブロックの BoundingClientRect に追従する。
 */
export default class BlockMenu extends BurgerEditorElement {
	#isHover: boolean;

	get hidden() {
		return !this.visible();
	}

	get isHover() {
		return this.#isHover;
	}

	/**
	 * コンストラクタ
	 * @param parentBlock 属するブロック
	 * @param el
	 */
	constructor(el: HTMLElement) {
		el.dataset.bge = 'bgb-menu';
		el.innerHTML = `
			<div class="bgb-menu-buttons">
				<div class="bgb-menu-btn-area-move">
					<button type="button" class="bgb-menu-move-up"><span>ひとつ上へ移動</span></button>
					<button type="button" class="bgb-menu-move-down"><span>ひとつ下へ移動</span></button>
				</div>
				<div class="bgb-menu-btn-area-command">
					<button type="button" class="bgb-menu-insert-before"><span>上にブロックを追加</span></button>
					<button type="button" class="bgb-menu-insert-after"><span>下にブロックを追加</span></button>
					<button type="button" class="bgb-menu-block-config"><span>オプション設定</span></button>
					<button type="button" class="bgb-menu-block-copy"><span>ブロックをコピー</span></button>
					<button type="button" class="bgb-menu-delete"><span>ブロックを削除</span></button>
				</div>
			</div>
		`;
		super(el);
		this.#isHover = false;

		this.hide();

		for (const button of this.node.querySelectorAll<HTMLButtonElement>('button')) {
			button.addEventListener('click', () => {
				if (button.matches('.bgb-menu-insert-before, .bgb-menu-insert-after')) {
					this.#insert(button.classList.contains('bgb-menu-insert-after'));
				} else if (button.matches('.bgb-menu-move-up, .bgb-menu-move-down')) {
					void this.#move(button.classList.contains('bgb-menu-move-up'));
				} else if (button.matches('.bgb-menu-block-config')) {
					this.#openConfig();
				} else if (button.matches('.bgb-menu-block-copy')) {
					this.#copy();
				} else if (button.matches('.bgb-menu-delete')) {
					void this.#delete();
				}
			});
		}
		this.node.addEventListener('mouseenter', () => (this.#isHover = true));
		this.node.addEventListener('mouseleave', () => (this.#isHover = false));
	}

	/**
	 * ブロックの矩形に合わせてメニュー位置を更新する
	 * @param rect ブロックの BoundingClientRect
	 */
	setPosition(rect: ClientRect) {
		this.node.style.top = `${rect.top}px`;
		this.node.style.left = `${rect.left}px`;
		this.node.style.width = `${rect.width}px`;
	}

	/**
	 * コピー
	 */
	#copy() {
		const currentBlock = BgE.editor.getCurrentBlock();
		if (BgE.editorStatus.isProcessed || !currentBlock) {
			return;
		}
		if (currentBlock.name === 'unknown') {
			alert(
				'このブロックをコピーするには、ブロックのアップデートが必要です。\nブロックをアップロードしてください。',
			);
			return;
		}
		this.hide();
		const html = currentBlock.getHTMLStringify();
		this.show();
		BgE.copyBlock(html);
		const notice = document.createElement('div');
		notice.className = 'bge-copy-notice';
		notice.setAttribute('role', 'status');
		notice.innerHTML =
			'<strong>ブロックをコピーしました</strong><p>ブロックの追加ボタンからペースト（貼り付ける）ことができます。</p>';
		document.querySelector('.bge-copy-notice')?.remove();
		document.body.append(notice);
		window.setTimeout(() => notice.remove(), 3000);
	}

	/**
	 * 削除
	 *
	 */
	async #delete() {
		const currentBlock = BgE.editor.getCurrentBlock();
		if (BgE.editorStatus.isProcessed || !currentBlock) {
			return;
		}
		if (
			confirm(
				'ブロック要素を削除します。\n削除したブロック要素はもとに戻すことはできません。\n削除してもよろしいですか？',
			)
		) {
			BgE.editorStatus.isProcessed = true;
			BgE.currentContentArea.blockMenu.hide();
			try {
				const node = currentBlock.node;
				const height = node.getBoundingClientRect().height;
				await node
					.animate?.(
						[
							{ height: `${height}px`, opacity: 1 },
							{ height: '0px', opacity: 0 },
						],
						500,
					)
					.finished.catch(() => {});
				BgE.editor.clearCurrentBlock();
				currentBlock.remove();
				BgE.save();
			} finally {
				BgE.editorStatus.isProcessed = false;
			}
		}
	}

	/**
	 * ブロック挿入
	 * @param isAfter
	 */
	#insert(isAfter: boolean) {
		const currentBlock = BgE.editor.getCurrentBlock();
		if (currentBlock) {
			BgE.insertionPoint.set(currentBlock, isAfter);
			BgE.blockListDialog.open();
		}
	}

	async #move(isUp: boolean) {
		const from = BgE.editor.getCurrentBlock()?.node;
		const to = isUp ? from?.previousElementSibling : from?.nextElementSibling;
		if (BgE.editorStatus.isProcessed || !from || !to) {
			return;
		}
		const before = [from, to].map((element) => element.getBoundingClientRect());
		BgE.editorStatus.isProcessed = true;
		this.hide();
		try {
			if (isUp) {
				to.before(from);
			} else {
				to.after(from);
			}
			await Promise.all(
				[from, to].map(async (element, index) => {
					const after = element.getBoundingClientRect();
					const start = before[index]!;
					await element
						.animate?.(
							[
								{
									transform: `translate(${start.left - after.left}px, ${start.top - after.top}px)`,
								},
								{ transform: 'none' },
							],
							{ duration: 600, easing: 'ease-in-out' },
						)
						.finished.catch(() => {});
				}),
			);
			BgE.save();
		} finally {
			BgE.editorStatus.isProcessed = false;
		}
	}

	/**
	 * オプション設定を開く
	 */
	#openConfig() {
		if (BgE.editorStatus.isProcessed) {
			return;
		}
		BgE.blockConfigDialog.open();
	}

	/**
	 * メニューアイコンの非表示
	 */
	override hide() {
		super.hide();
		for (const button of this.node.querySelectorAll<HTMLButtonElement>(
			'.bgb-menu-move-up, .bgb-menu-move-down',
		)) {
			button.disabled = false;
		}
	}

	override show() {
		super.show();
		const block = BgE.editor.getCurrentBlock();
		if (block) {
			this.node.querySelector<HTMLButtonElement>('.bgb-menu-move-up')!.disabled =
				!block.existPrev();
			this.node.querySelector<HTMLButtonElement>('.bgb-menu-move-down')!.disabled =
				!block.existNext();
		}
	}
}
