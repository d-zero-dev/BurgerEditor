import * as BgE from '../../BgE.js';
import Util from '../Util.js';

/** 同じ CMS のフォームと Addon に埋め込まれるダイアログ。 */
abstract class EditorDialog {
	readonly el: HTMLElement;
	readonly #anchor = document.createComment('BurgerEditor dialog');
	readonly #dialog = document.createElement('dialog');
	#modalListeners?: AbortController;

	#opener: HTMLElement | null = null;
	readonly #overlay = document.createElement('div');

	constructor(el: HTMLElement | null, options: { buttons: Record<string, string> }) {
		if (!el) {
			throw new Error('要素の取得に失敗しました。');
		}
		this.el = el;
		el.before(this.#anchor);
		const titlebar = document.createElement('div');
		titlebar.className = 'bge-dialog-titlebar';
		const title = document.createElement('span');
		title.textContent = el.dataset.title ?? '';
		title.id = `${el.id}-title`;
		const dismiss = document.createElement('button');
		dismiss.type = 'button';
		dismiss.setAttribute('aria-label', '閉じる');
		dismiss.textContent = '×';
		dismiss.addEventListener('click', () => this.close());
		titlebar.append(title, dismiss);
		titlebar.addEventListener('pointerdown', (event) => {
			if (event.button !== 0 || (event.target as Element | null)?.closest('button')) {
				return;
			}
			const { left, top, width, height } = this.#dialog.getBoundingClientRect();
			const pointer = { x: event.clientX, y: event.clientY };
			titlebar.setPointerCapture(event.pointerId);
			const onMove = (move: PointerEvent) => {
				const x = Math.max(
					0,
					Math.min(window.innerWidth - width, left + move.clientX - pointer.x),
				);
				const y = Math.max(
					0,
					Math.min(window.innerHeight - height, top + move.clientY - pointer.y),
				);
				Object.assign(this.#dialog.style, {
					inset: `${y}px auto auto ${x}px`,
					margin: '0',
				});
			};
			titlebar.addEventListener('pointermove', onMove);
			titlebar.addEventListener(
				'lostpointercapture',
				() => titlebar.removeEventListener('pointermove', onMove),
				{ once: true },
			);
		});
		const buttons = document.createElement('div');
		buttons.className = 'bge-dialog-buttons';
		for (const [method, label] of Object.entries(options.buttons)) {
			const button = document.createElement('button');
			button.type = 'button';
			button.textContent = label;
			button.addEventListener('click', () => {
				if (method === 'close') {
					this.close();
				} else if (method === 'complete') {
					void this.complete();
				}
			});
			buttons.append(button);
		}
		this.#dialog.className = 'bge-editor-dialog';
		this.#dialog.setAttribute('aria-labelledby', title.id);
		this.#dialog.setAttribute('aria-modal', 'true');
		this.#dialog.append(titlebar, el, buttons);
		this.#overlay.className = 'bge-editor-dialog-overlay';
		this.#overlay.hidden = true;
		document.body.append(this.#overlay, this.#dialog);
		this.#dialog.addEventListener('cancel', (event) => {
			event.preventDefault();
			this.close();
		});
		this.#dialog.addEventListener('keydown', (event) => {
			if (event.key === 'Escape' && this.el.id === 'ContentsEditArea') {
				event.preventDefault();
				this.close();
			}
		});
	}

	close() {
		if (!this.#dialog.open) {
			return;
		}
		this.#modalListeners?.abort();
		this.#dialog.close();
		this.#overlay.hidden = true;
		this._close();
		BgE.currentContentArea.save();
		this.#opener?.focus();
	}
	complete(): void | Promise<void> {}
	destroy() {
		this.#modalListeners?.abort();
		this.#anchor.replaceWith(this.el);
		this.#dialog.remove();
		this.#overlay.remove();
	}

	open(..._args: unknown[]) {
		if (this.#dialog.open) {
			return;
		}
		this.#opener = document.activeElement as HTMLElement | null;
		this.#dialog.style.removeProperty('inset');
		this.#dialog.style.removeProperty('margin');
		this.#dialog.style.removeProperty('height');
		this.#dialog.style.width = `${Util.getDialogSize(1200, 'width')}px`;
		if (this.el.id === 'ContentsEditArea') {
			// CKEditor はリンクなどのポップアップを body 直下に作る。
			this.#overlay.hidden = false;
			this.#dialog.show();
			this.#modalListeners = new AbortController();
			document.addEventListener(
				'focusin',
				(event) => {
					const target = event.target as Element | null;
					if (
						target?.closest('.cke_dialog, .cke_panel, .cke_combopanel, .cke_menu_panel')
					) {
						return;
					}
					if (!this.#dialog.contains(target)) {
						this.#dialog.querySelector('button')?.focus();
					}
				},
				{ signal: this.#modalListeners.signal },
			);
		} else {
			this.#dialog.showModal();
		}
		this._open();
	}

	reset() {
		for (const input of this.el.querySelectorAll<
			HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
		>('input, select, textarea')) {
			input.value = '';
		}
	}

	protected _close(): void {}

	protected _open(): void {}
}

export default EditorDialog;
