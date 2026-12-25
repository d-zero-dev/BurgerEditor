/**
 * JSX typing for the `focusgroup` and `focusgroupstart` attributes.
 *
 * React 19 passes unknown lowercase attributes through to the DOM; this
 * augmentation makes them type-check. `focusgroup` leaves the single tab
 * stop and the arrow key navigation of a composite widget to the browser,
 * and leaves selection to the author. See the
 * {@link https://open-ui.org/components/scoped-focusgroup.explainer/ | Scoped Focusgroup explainer}.
 * Remove the augmentation once `@types/react` declares these attributes.
 */
import 'react';

declare module 'react' {
	// eslint-disable-next-line @typescript-eslint/no-unused-vars -- 宣言マージには元の型パラメータリストと同一である必要がある
	interface HTMLAttributes<T> {
		/**
		 * Behavior token and modifiers, e.g. `'toolbar'` or
		 * `'tablist nomemory'`.
		 */
		focusgroup?: string;

		/**
		 * Marks the item that receives focus when entering the focusgroup.
		 * React drops boolean values of unknown attributes, so pass `''`.
		 */
		focusgroupstart?: '';
	}
}

/**
 * Focusgroup attributes. Re-exported (rather than imported for side effects
 * only) so that the module augmentation above survives d.ts bundling and
 * reaches consumers.
 * @example
 * ```tsx
 * const attributes: FocusgroupAttributes = { focusgroup: 'tablist nomemory' };
 *
 * <div role="tablist" {...attributes}>
 * 	<button type="button" role="tab" focusgroupstart="">
 * 		画像1
 * 	</button>
 * </div>;
 * ```
 */
export interface FocusgroupAttributes {
	readonly focusgroup?: string;
	readonly focusgroupstart?: '';
}
