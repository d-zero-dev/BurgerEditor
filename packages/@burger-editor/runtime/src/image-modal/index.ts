import { elementsIn } from '../scope.js';

/**
 * Image Modal Configuration
 * @example
 * ```ts
 * const imageModal: ImageModalConfig = { closeButtonLabel: 'Close', closedby: 'closerequest' };
 * ```
 */
export interface ImageModalConfig {
	/**
	 * CSS selector for target containers
	 * @default '[data-bge]'
	 */
	readonly selector?: string;

	/**
	 * Close button label
	 * @default '閉じる'
	 */
	readonly closeButtonLabel?: string;

	/**
	 * Dialog closedby attribute value
	 * Controls how the dialog can be closed
	 * - "any": ESC key or backdrop click (default)
	 * - "closerequest": ESC key only
	 * - "none": the close button only (ESC and backdrop click do not close it where `closedby` is supported)
	 * @default 'any'
	 */
	readonly closedby?: 'any' | 'closerequest' | 'none';
}

/**
 * Adds a dialog for each `command="show-modal"` button in `scope` that is not in
 * `done`, and points the button at it with `commandfor` (Invoker Commands API).
 * Each cleanup removes the dialog and the `commandfor`.
 * @param scope - the range to look in, the element itself included
 * @param config - the image modal configuration
 * @param done - the buttons set up already; updated
 * @param cleanups - the cleanups of the runtime; appended to
 * @see https://developer.mozilla.org/en-US/docs/Web/API/Invoker_Commands_API
 */
export function setupImageModals(
	scope: Document | Element | ShadowRoot,
	config: ImageModalConfig,
	done: WeakSet<Element>,
	cleanups: (() => void)[],
): void {
	const {
		selector = '[data-bge]',
		closeButtonLabel = '閉じる',
		closedby = 'any',
	} = config;

	for (const button of elementsIn(scope, '[command="show-modal"]')) {
		if (done.has(button)) {
			continue;
		}
		// Find associated container (search from parent to avoid button itself)
		const container = button.parentElement?.closest(selector);
		if (!container) {
			// eslint-disable-next-line no-console
			console.warn('[BurgerEditor] Image modal: container not found for button:', button);
			continue;
		}

		const picture = container.querySelector('picture');
		if (!picture) {
			// eslint-disable-next-line no-console
			console.warn(
				'[BurgerEditor] Image modal: picture element not found in container:',
				container,
			);
			continue;
		}

		done.add(button);
		const dialogId = `bge-modal-${Math.random().toString(36).slice(2, 11)}`;
		const dialog = createDialog(picture, { dialogId, closeButtonLabel, closedby });
		container.append(dialog);
		const previous = button.getAttribute('commandfor');
		button.setAttribute('commandfor', dialogId);
		cleanups.push(() => {
			done.delete(button);
			dialog.remove();
			if (previous === null) {
				button.removeAttribute('commandfor');
			} else {
				button.setAttribute('commandfor', previous);
			}
		});
	}
}

/**
 * Create dialog element with image
 * @param picture - Picture element to display in modal
 * @param options - Dialog configuration options
 * @param options.dialogId - the id the button's `commandfor` points at
 * @param options.closeButtonLabel - the text of the close button
 * @param options.closedby - the `closedby` attribute of the dialog
 * @returns Created dialog element
 */
function createDialog(
	picture: HTMLPictureElement,
	options: {
		dialogId: string;
		closeButtonLabel: string;
		closedby: 'any' | 'closerequest' | 'none';
	},
): HTMLDialogElement {
	const { dialogId, closeButtonLabel, closedby } = options;
	const doc = picture.ownerDocument;

	const dialog = doc.createElement('dialog');
	dialog.id = dialogId;
	dialog.setAttribute('closedby', closedby);

	const pictureClone = picture.cloneNode(true);

	const closeButton = doc.createElement('button');
	closeButton.setAttribute('command', 'close');
	closeButton.setAttribute('commandfor', dialogId);
	closeButton.type = 'button';

	const span = doc.createElement('span');
	span.textContent = closeButtonLabel;
	closeButton.append(span);

	dialog.append(closeButton, pictureClone);

	return dialog;
}
