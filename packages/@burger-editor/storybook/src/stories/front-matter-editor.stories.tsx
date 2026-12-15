import type { Meta, StoryObj } from '@storybook/react-vite';

import { FrontMatterEditorView, FrontMatterStore } from '@burger-editor/client/ui';
import { useEffect, useState } from 'react';
import { expect, fireEvent, fn, within } from 'storybook/test';

/**
 * `FrontMatterEditorView` reads its fields from a `FrontMatterStore`
 * instead of an `initialData`/`onDataChange` prop pair; this story-only
 * wrapper keeps the `{initialData}` args shape the stories below use.
 *
 * It passes the data to save (`getData()`) to `onDataChange` on every
 * change, so the Actions panel shows the result of an edit.
 * @param root0
 * @param root0.initialData
 * @param root0.onDataChange
 */
function FrontMatterEditorStory({
	initialData,
	onDataChange,
}: {
	readonly initialData: Record<string, unknown>;
	readonly onDataChange?: (data: Record<string, unknown>) => void;
}) {
	const [store] = useState(() => new FrontMatterStore(initialData));
	useEffect(
		() => store.subscribe(() => onDataChange?.(store.getData())),
		[store, onDataChange],
	);
	return <FrontMatterEditorView store={store} />;
}

const meta = {
	title: 'Client/Components/FrontMatterEditor',
	component: FrontMatterEditorStory,
	// localのページ本文（app.tsx）に直接配置され、独自CSS
	// （local/style/app.cssの.fm-editor*）で完結するためラップしない
	parameters: { wrapper: 'none' },
	args: { onDataChange: fn() },
} satisfies Meta<typeof FrontMatterEditorStory>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
	args: {
		initialData: {
			title: 'ページタイトル',
			description: 'ページの説明文です。',
			publishedAt: '2026-08-01',
		},
	},
};

export const Empty: Story = {
	args: {
		initialData: {},
	},
};

export const Collapsed: Story = {
	args: {
		initialData: {
			title: 'ページタイトル',
		},
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const summary = canvas.getByText('Front Matter');
		// summary の開閉は UA の click で、Invoker Command ではない。
		// click() は ESLint が禁止しているので、同じイベントを送る
		summary.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
		await expect(canvas.getByText('title')).not.toBeVisible();
	},
};

export const MixedFieldTypes: Story = {
	args: {
		initialData: {
			title: 'ページタイトル',
			viewCount: 128,
			isPublished: true,
			publishedAt: '2026-08-01',
			tags: ['news', 'release'],
		},
	},
};

/**
 * 日付と日時の値。日付・日時の文字列は先頭に書かれた日付を、`Date` は UTC の日付部分を
 * 表示するので、どのタイムゾーンで開いても、どれも 2026-08-01 と表示される。
 * `yamlDate` は、local が YAML の日付（`date: 2026-08-01`）をエディタに渡す形。
 * 日付を選び直すと、時刻とタイムゾーンは残り（`yamlDate` は日付だけになる）、
 * Actions パネルの `onDataChange` に出る
 */
export const DateValues: Story = {
	args: {
		initialData: {
			date: '2026-08-01',
			yamlDate: '2026-08-01T00:00:00.000Z',
			localDateTime: '2026-08-01T23:30:00',
			offsetDateTime: '2026-08-01T03:00:00+09:00',
			dateObject: new Date('2026-08-01T00:00:00Z'),
		},
	},
	play: async ({ args, canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.getByLabelText('date')).toHaveValue('2026-08-01');
		await expect(canvas.getByLabelText('yamlDate')).toHaveValue('2026-08-01');
		await expect(canvas.getByLabelText('localDateTime')).toHaveValue('2026-08-01');
		await expect(canvas.getByLabelText('offsetDateTime')).toHaveValue('2026-08-01');
		await expect(canvas.getByLabelText('dateObject')).toHaveValue('2026-08-01');

		await fireEvent.change(canvas.getByLabelText('offsetDateTime'), {
			target: { value: '2026-12-31' },
		});
		await expect(args.onDataChange).toHaveBeenLastCalledWith(
			expect.objectContaining({ offsetDateTime: '2026-12-31T03:00:00+09:00' }),
		);

		await fireEvent.change(canvas.getByLabelText('yamlDate'), {
			target: { value: '2026-12-31' },
		});
		await expect(args.onDataChange).toHaveBeenLastCalledWith(
			expect.objectContaining({ yamlDate: '2026-12-31' }),
		);
	},
};
