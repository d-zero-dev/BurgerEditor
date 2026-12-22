import { useId } from 'react';

import '../focusgroup.js';
import { useCommand } from '../use-command.js';

import styles from './tabs.module.css';

/**
 * Controlled tab list. Selection is lifted to the parent via
 * `current`/`onChange`, which is called only for a tab other than
 * `current`. Update `current` synchronously in `onChange`: a click delivers
 * both `focus` and `command`, and the second one is ignored only once
 * `current` has changed.
 *
 * The `focusgroup` attribute provides the single tab stop and the Left /
 * Right arrow and Home / End navigation (wrapping at both ends), and
 * selection follows focus. Without `focusgroup` support (Chrome before 150,
 * for example) every tab is its own tab stop and a tab is selected only when
 * activated. See the
 * {@link https://open-ui.org/components/scoped-focusgroup.explainer/ | Scoped Focusgroup explainer}.
 *
 * Inside a `<dialog>` the selected tab carries `autofocus`: if the tabs are
 * rendered by the time `showModal()` is called, the dialog opens with that
 * tab focused, ahead of any earlier control without `autofocus`.
 *
 * The tab panel itself is rendered by the parent, which points back at the
 * selected tab with `aria-labelledby`.
 * @param root0
 * @param root0.current - Index of the selected tab
 * @param root0.onChange - Called with the index of the newly selected tab
 * @param root0.contentId - Id of the tab panel the tabs control
 * @param root0.length - Number of tabs (default: 2)
 * @param root0.label - Accessible name of the tab list
 * @param root0.createTabId - Id of each tab button, for the panel's `aria-labelledby`
 * @param root0.createLabel - Text of each tab button (default: `画像1`, `画像2`, …)
 * @example
 * ```tsx
 * const uid = useId();
 * const createTabId = (index: number) => `${uid}-tab-${index}`;
 * const [current, setCurrent] = useState(0);
 * // パネルの先頭の内容がフォーカスできないときは、パネルに tabIndex={0} を付ける
 * return (
 * 	<>
 * 		<Tabs
 * 			current={current}
 * 			onChange={setCurrent}
 * 			contentId={`${uid}-panel`}
 * 			label="画像の切り替え"
 * 			createTabId={createTabId}
 * 		/>
 * 		<div
 * 			id={`${uid}-panel`}
 * 			role="tabpanel"
 * 			aria-labelledby={createTabId(current)}
 * 			tabIndex={0}>
 * 			{current === 0 ? <PcPreview /> : <SpPreview />}
 * 		</div>
 * 	</>
 * );
 * ```
 */
export function Tabs({
	current,
	onChange,
	contentId,
	length = 2,
	label,
	createTabId,
	createLabel = (index) => `画像${index + 1}`,
}: {
	readonly current: number;
	readonly onChange: (index: number) => void;
	readonly contentId: string;
	readonly length?: number;
	readonly label: string;
	readonly createTabId: (index: number) => string;
	readonly createLabel?: (index: number) => string;
}) {
	const listId = useId();

	// 選択中のタブは通知しない。クリックでは focus と command の両方が届き、
	// ダイアログを開いたときや Shift+Tab で戻ったときにも focus が届くので、
	// 通知すると、押し直していないのに親の切り替え処理が走る
	const select = (index: number) => {
		if (index !== current) {
			onChange(index);
		}
	};

	// 押下は command でも受ける。クリックしたボタンにフォーカスを移さない
	// ブラウザでは focus が届かない
	const rootRef = useCommand<HTMLDivElement>({
		'--select-tab': (e) => {
			select(Number((e.source as HTMLButtonElement | null)?.value));
		},
	});

	return (
		<div
			role="tablist"
			aria-label={label}
			// 戻る先を常に選択中のタブにする（nomemory と focusgroupstart）
			focusgroup="tablist nomemory"
			ref={rootRef}
			id={listId}
			className={styles['tablist']}>
			{Array.from({ length }, (_, index) => (
				<button
					key={index}
					// showModal() は focusgroupstart を見ず、先頭のタブにフォーカスする。
					// React の autoFocus は属性を出さないので、ref で付ける。ダイアログの
					// 外では、ページの読み込み時にフォーカスを取るので付けない
					ref={(el) => {
						el?.toggleAttribute('autofocus', current === index && !!el.closest('dialog'));
					}}
					id={createTabId(index)}
					type="button"
					role="tab"
					aria-controls={contentId}
					aria-selected={current === index}
					focusgroupstart={current === index ? '' : undefined}
					command="--select-tab"
					commandfor={listId}
					value={index}
					// focusgroup に未対応のブラウザでは、タブが 1 つずつ Tab で止まる。
					// フォーカスで選ぶと通り抜けるだけで選択が変わるので、押下だけで選ぶ
					onFocus={() => {
						if ('focusGroup' in HTMLElement.prototype) {
							select(index);
						}
					}}>
					{createLabel(index)}
				</button>
			))}
		</div>
	);
}
