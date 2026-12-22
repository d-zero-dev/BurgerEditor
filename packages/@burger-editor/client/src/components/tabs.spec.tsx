import { cleanup, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';

import { Tabs } from './tabs.js';

// 実際のキー入力とクリックを、ブラウザが配る順のまま検査する。act 環境では React の
// 更新が act を抜けるまで反映されず、クリックの focus と command の間で再レンダー
// されないので、利用者のブラウザと順序が変わる
beforeEach(() => {
	vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', false);
});

afterEach(() => {
	cleanup();
	vi.unstubAllGlobals(); // cspell:disable-line
});

const createTabId = (index: number) => `tab-${index}`;

/**
 * 選択を state で持つ 3 タブの画面。タブ一覧の前後に、フォーカスの出入りを
 * 確かめる入力欄を置く
 * @param root0
 * @param root0.onChange
 */
function Harness({ onChange }: { readonly onChange?: (index: number) => void }) {
	const [current, setCurrent] = useState(0);
	return (
		<>
			<input aria-label="前" />
			<Tabs
				current={current}
				onChange={(index) => {
					onChange?.(index);
					setCurrent(index);
				}}
				contentId="panel"
				length={3}
				label="画像の切り替え"
				createTabId={createTabId}
			/>
			<div id="panel" role="tabpanel" aria-labelledby={createTabId(current)} tabIndex={0}>
				パネル
			</div>
		</>
	);
}

/**
 * タブの番号（1 始まり）からボタンを取得する
 * @param number
 */
function tab(number: number) {
	return screen.getByRole('tab', { name: `画像${number}` });
}

/**
 * フォーカスのあるタブが、選択もされていることを確かめる
 * @param number
 */
async function expectActiveTab(number: number) {
	await expect.poll(() => document.activeElement).toBe(tab(number));
	await expect.poll(() => tab(number).getAttribute('aria-selected')).toBe('true');
}

describe('Tabs のキーボードとポインターの操作', () => {
	test('タブ一覧は名前を持ち、タブパネルは選択中のタブから名前が付く', async () => {
		render(<Harness />);

		expect(screen.getByRole('tablist', { name: '画像の切り替え' })).toBeTruthy();
		expect(screen.getByRole('tabpanel', { name: '画像1' })).toBeTruthy();

		await userEvent.click(tab(2));

		await expect
			.poll(() => screen.queryByRole('tabpanel', { name: '画像2' }))
			.not.toBeNull();
	});

	test('矢印キーで移ったタブが選択され、両端で折り返す', async () => {
		render(<Harness />);
		screen.getByLabelText('前').focus();
		await userEvent.tab();
		await expectActiveTab(1);

		await userEvent.keyboard('{ArrowRight}');
		await expectActiveTab(2);
		await userEvent.keyboard('{ArrowRight}');
		await expectActiveTab(3);
		await userEvent.keyboard('{ArrowRight}');
		await expectActiveTab(1);
		await userEvent.keyboard('{ArrowLeft}');
		await expectActiveTab(3);
	});

	test('Home と End で両端へ移り、移った先が選択される', async () => {
		render(<Harness />);
		screen.getByLabelText('前').focus();
		await userEvent.tab();

		await userEvent.keyboard('{End}');
		await expectActiveTab(3);
		await userEvent.keyboard('{Home}');
		await expectActiveTab(1);
	});

	test('上下の矢印キーでは移動しない', async () => {
		const onChange = vi.fn();
		render(<Harness onChange={onChange} />);
		screen.getByLabelText('前').focus();
		await userEvent.tab();

		await userEvent.keyboard('{ArrowDown}');
		await userEvent.keyboard('{ArrowUp}');

		await expectActiveTab(1);
		expect(onChange).not.toHaveBeenCalled();
	});

	test('Tab でタブパネルへ抜け、Shift+Tab で選択中のタブに戻る', async () => {
		render(<Harness />);
		screen.getByLabelText('前').focus();
		await userEvent.tab();
		await userEvent.keyboard('{ArrowRight}');
		await expectActiveTab(2);

		await userEvent.tab();
		expect(document.activeElement).toBe(screen.getByRole('tabpanel'));

		await userEvent.tab({ shift: true });
		await expectActiveTab(2);
	});

	test('選択が親の側で変わったあとも、戻るときは選択中のタブに入る', async () => {
		const onChange = vi.fn();
		const tabs = (current: number) => (
			<>
				<input aria-label="前" />
				<Tabs
					current={current}
					onChange={onChange}
					contentId="panel"
					length={3}
					label="画像の切り替え"
					createTabId={createTabId}
				/>
				<input aria-label="後" />
			</>
		);
		const { rerender } = render(tabs(0));
		screen.getByLabelText('前').focus();
		await userEvent.tab();
		await userEvent.tab();
		expect(document.activeElement).toBe(screen.getByLabelText('後'));

		rerender(tabs(2));
		await userEvent.tab({ shift: true });

		expect(document.activeElement).toBe(tab(3));
		expect(onChange).not.toHaveBeenCalled();
	});

	test('選んでいないタブのクリックは、onChange を 1 回だけ呼ぶ', async () => {
		const onChange = vi.fn();
		render(<Harness onChange={onChange} />);

		await userEvent.click(tab(2));

		await expectActiveTab(2);
		expect(onChange.mock.calls).toEqual([[1]]);
	});

	test('選択中のタブは、クリック・Enter・Space・フォーカスの出入りで onChange を呼ばない', async () => {
		const onChange = vi.fn();
		render(<Harness onChange={onChange} />);
		screen.getByLabelText('前').focus();
		await userEvent.tab();

		await userEvent.click(tab(1));
		await userEvent.keyboard('{Enter}');
		await userEvent.keyboard(' ');
		await userEvent.tab();
		await userEvent.tab({ shift: true });

		await expectActiveTab(1);
		expect(onChange).not.toHaveBeenCalled();
	});

	test.each([0, 1])(
		'選択が %i 番目のままダイアログを開くと、選択中のタブにフォーカスし、onChange は呼ばない',
		async (current) => {
			const onChange = vi.fn();
			const { container } = render(
				<dialog>
					<Tabs
						current={current}
						onChange={onChange}
						contentId="panel"
						label="画像の切り替え"
						createTabId={createTabId}
					/>
				</dialog>,
			);
			const dialog = container.querySelector('dialog')!;

			dialog.showModal();

			await expect.poll(() => document.activeElement).toBe(tab(current + 1));
			expect(onChange).not.toHaveBeenCalled();
			dialog.close();
		},
	);

	test('focusgroup に対応していないブラウザでは、フォーカスが移るだけでは選ばず、押下で選ぶ', async () => {
		const descriptor = Object.getOwnPropertyDescriptor(
			HTMLElement.prototype,
			'focusGroup',
		)!;
		delete (HTMLElement.prototype as { focusGroup?: unknown }).focusGroup;
		try {
			const onChange = vi.fn();
			render(<Harness onChange={onChange} />);

			tab(2).focus();
			expect(document.activeElement).toBe(tab(2));
			expect(onChange).not.toHaveBeenCalled();

			await userEvent.keyboard('{Enter}');

			await expectActiveTab(2);
			await userEvent.click(tab(3));
			await expectActiveTab(3);
			expect(onChange.mock.calls).toEqual([[1], [2]]);
		} finally {
			Object.defineProperty(HTMLElement.prototype, 'focusGroup', descriptor);
		}
	});

	test('選択が移った後にダイアログを開くと、新しく選択中のタブにフォーカスする', async () => {
		const inDialog = (current: number) => (
			<dialog>
				<Tabs
					current={current}
					onChange={vi.fn()}
					contentId="panel"
					label="画像の切り替え"
					createTabId={createTabId}
				/>
			</dialog>
		);
		const { container, rerender } = render(inDialog(0));
		rerender(inDialog(1));
		const dialog = container.querySelector('dialog')!;

		dialog.showModal();

		await expect.poll(() => document.activeElement).toBe(tab(2));
		expect(dialog.querySelectorAll('[autofocus]')).toHaveLength(1);
		dialog.close();
	});

	test('ダイアログの外では、ページの初期フォーカスを取らないように autofocus を付けない', () => {
		render(<Harness />);

		expect(screen.getByRole('tablist').querySelector('[autofocus]')).toBeNull();
	});
});
