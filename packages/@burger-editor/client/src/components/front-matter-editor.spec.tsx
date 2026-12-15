/* @jsxImportSource react */
import type { FrontMatterEditorHandle } from './front-matter-editor.js';

import { fireEvent, screen } from '@testing-library/react';
import { act } from 'react';
import { test, expect, beforeEach, afterEach, vi, describe } from 'vitest';
import { commands } from 'vitest/browser';

import '../../../local/style/app.css';
import { createFrontMatterEditor, FrontMatterStore } from './front-matter-editor.js';

let container: HTMLElement;
let editor: FrontMatterEditorHandle | null = null;

beforeEach(() => {
	container = document.createElement('div');
	document.body.append(container);
});

afterEach(() => {
	act(() => {
		editor?.unmount();
	});
	editor = null;
	document.body.innerHTML = '';
});

/**
 * エディタをマウントする
 * @param initialData - 初期Front Matter
 * @param onUpdated - 更新コールバック
 * @param hasFrontMatter - Front Matterが元から存在したか
 */
function mount(
	initialData: Record<string, unknown>,
	onUpdated?: (data: Record<string, unknown>) => void,
	hasFrontMatter = true,
) {
	act(() => {
		editor = createFrontMatterEditor({
			container,
			initialData,
			hasFrontMatter,
			onUpdated,
		});
	});
	return editor as unknown as FrontMatterEditorHandle;
}

/**
 * 実Chromium（Baseline 2025）はInvoker Commands APIをネイティブ実装
 * 済みだが、他spec群と実装を揃えるためここでも意図的にcommandfor先へ
 * 合成commandイベントを送ってボタン起動を再現する（実クリック駆動への
 * 切り替えは別スコープと判断し見送り済み）
 * @param button
 */
function invokeCommand(button: HTMLElement) {
	const targetId = button.getAttribute('commandfor');
	const target = targetId ? document.getElementById(targetId) : null;
	if (!target) {
		throw new Error('commandfor target not found');
	}
	const event = new Event('command');
	Object.assign(event, { command: button.getAttribute('command'), source: button });
	act(() => {
		target.dispatchEvent(event);
	});
}

/**
 * label文字列からフィールド入力要素を取得する
 * @param label
 */
function getField(label: string) {
	return screen.getByLabelText<HTMLInputElement>(label);
}

/**
 * 折りたたみの見出し。testing-library の role 計算は summary を button として
 * 公開しないため、この spec の container から要素を取る
 */
function getSummary(): HTMLElement {
	const summary = container.querySelector('summary');
	expect(summary).toBeInstanceOf(HTMLElement);
	return summary as HTMLElement;
}

describe('レンダリング', () => {
	test('初期データから型別のinputが描画される', () => {
		mount({
			title: 'ページタイトル',
			count: 42,
			published: true,
			date: '2026-01-15',
			tags: ['a', 'b'],
		});

		expect(getField('title').type).toBe('text');
		expect(getField('title').value).toBe('ページタイトル');
		expect(getField('count').type).toBe('number');
		expect(getField('count').value).toBe('42');
		expect(getField('published').type).toBe('checkbox');
		expect(getField('published').checked).toBe(true);
		expect(getField('date').type).toBe('date');
		expect(getField('date').value).toBe('2026-01-15');
		const tags = screen.getByLabelText<HTMLTextAreaElement>('tags');
		expect(tags.tagName).toBe('TEXTAREA');
		expect(JSON.parse(tags.value)).toEqual(['a', 'b']);
	});

	test('フィールドが無い場合は空メッセージを表示する', () => {
		mount({});
		expect(
			screen.getByText(
				'フィールドがありません。「+ 追加」ボタンでフィールドを追加してください。',
			),
		).toBeTruthy();
	});
});

describe('折りたたみ', () => {
	test('summaryの活性化でopenが切り替わり、名前はFront Matterで印を含まない', () => {
		mount({ title: 'A' });

		const summary = getSummary();
		const details = summary.closest('details');
		expect(summary.textContent).toBe('Front Matter');
		expect(getComputedStyle(summary, '::before').content).toBe('"▼" / ""');
		expect(details?.open).toBe(true);

		act(() => {
			fireEvent.click(summary);
		});
		expect(details?.open).toBe(false);
		expect(getComputedStyle(summary, '::before').content).toBe('"▶" / ""');

		act(() => {
			fireEvent.click(summary);
		});
		expect(details?.open).toBe(true);
	});

	test('閉じてもフィールドはDOMに残り、入力中の値は同じ要素に残る', () => {
		mount({ tags: ['a'] });
		const textarea = screen.getByLabelText<HTMLTextAreaElement>('tags');
		fireEvent.change(textarea, { target: { value: '["a",' } });

		const summary = getSummary();
		act(() => {
			fireEvent.click(summary);
		});

		expect(summary.closest('details')?.open).toBe(false);
		expect(textarea.isConnected).toBe(true);
		expect(textarea.value).toBe('["a",');
		expect(textarea.checkVisibility()).toBe(false);

		act(() => {
			fireEvent.click(summary);
		});
		expect(screen.getByLabelText('tags')).toBe(textarea);
		expect(textarea.value).toBe('["a",');
	});

	test('閉じたまま再レンダーしてもdetailsは開かない', () => {
		mount({ title: 'A' });
		const summary = getSummary();
		const details = summary.closest('details');

		act(() => {
			fireEvent.click(summary);
		});
		expect(details?.open).toBe(false);

		invokeCommand(screen.getByRole('button', { name: '+ 追加' }));

		expect(details?.open).toBe(false);
		expect(screen.getByRole('heading', { name: 'フィールドを追加' })).toBeTruthy();
	});

	test('追加ボタンはsummaryの外にあり、閉じても押せ、開閉しない', () => {
		mount({});
		const summary = getSummary();
		const add = screen.getByRole('button', { name: '+ 追加' });
		expect(summary.contains(add)).toBe(false);

		act(() => {
			fireEvent.click(summary);
		});

		expect(summary.closest('details')?.open).toBe(false);
		expect(add.isConnected).toBe(true);
		const rect = add.getBoundingClientRect();
		expect(
			document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2),
		).toBe(add);
		invokeCommand(add);
		expect(summary.closest('details')?.open).toBe(false);
	});
});

describe('focus保持', () => {
	test('入力途中に別フィールドを削除してもinput要素とフォーカスが維持される', () => {
		mount({ title: 'A', body: 'B' });

		const input = getField('title');
		act(() => {
			input.focus();
		});
		fireEvent.change(input, { target: { value: 'A追記' } });
		expect(document.activeElement).toBe(input);

		// bodyフィールドを削除（フィールド一覧が更新される操作）
		const deleteButtons = screen.getAllByRole('button', { name: '×' });
		invokeCommand(deleteButtons[1] as HTMLElement);

		// 全再描画（innerHTML消去→再構築）ではフィールドが作り直されて
		// 入力中のfocus/caret/IMEが失われる。Reactの差分更新では同一要素が残る
		const inputAfter = getField('title');
		expect(inputAfter).toBe(input);
		expect(inputAfter.value).toBe('A追記');
		expect(document.activeElement).toBe(input);
	});
});

describe('編集', () => {
	test('値の変更がonUpdatedとgetData()に反映される', () => {
		const onUpdated = vi.fn();
		const handle = mount({ title: 'A' }, onUpdated);

		fireEvent.change(getField('title'), { target: { value: '新タイトル' } });

		expect(onUpdated).toHaveBeenCalledWith({ title: '新タイトル' });
		expect(handle.getData()).toEqual({ title: '新タイトル' });
	});

	test('数値フィールドを空にするとnullになる', () => {
		const handle = mount({ count: 10 });

		fireEvent.change(getField('count'), { target: { value: '' } });

		expect(handle.getData()).toEqual({ count: null });
	});

	test('不正なJSONの間は確定値を変えずエラー表示し、修正すると反映される', () => {
		const handle = mount({ tags: ['a'] });
		const textarea = screen.getByLabelText<HTMLTextAreaElement>('tags');

		fireEvent.change(textarea, { target: { value: '["a",' } });

		expect(textarea.value).toBe('["a",');
		expect(textarea.classList.contains('fm-editor-error')).toBe(true);
		expect(handle.getData()).toEqual({ tags: ['a'] });

		fireEvent.change(textarea, { target: { value: '["a","b"]' } });

		expect(textarea.classList.contains('fm-editor-error')).toBe(false);
		expect(handle.getData()).toEqual({ tags: ['a', 'b'] });
	});
});

describe('フィールドの追加と削除', () => {
	test('ダイアログのsubmitでフィールドが追加されonUpdatedが発火する', () => {
		const onUpdated = vi.fn();
		const handle = mount({}, onUpdated);

		invokeCommand(screen.getByRole('button', { name: '+ 追加' }));

		const keyInput = screen.getByLabelText('キー名');
		fireEvent.change(keyInput, { target: { value: 'author' } });
		act(() => {
			fireEvent.submit(keyInput.closest('form') as HTMLFormElement);
		});

		expect(handle.getData()).toEqual({ author: '' });
		expect(onUpdated).toHaveBeenCalledWith({ author: '' });
		expect(getField('author')).toBeTruthy();
	});

	test('既存キーと重複するフィールドは追加されない', () => {
		const handle = mount({ title: '既存' });

		invokeCommand(screen.getByRole('button', { name: '+ 追加' }));

		const keyInput = screen.getByLabelText('キー名');
		fireEvent.change(keyInput, { target: { value: 'title' } });
		act(() => {
			fireEvent.submit(keyInput.closest('form') as HTMLFormElement);
		});

		expect(handle.getData()).toEqual({ title: '既存' });
	});

	test('削除ボタンで該当フィールドだけが消える', () => {
		const onUpdated = vi.fn();
		const handle = mount({ title: 'A', body: 'B' }, onUpdated);

		invokeCommand(screen.getAllByRole('button', { name: '×' })[0] as HTMLElement);

		expect(handle.getData()).toEqual({ body: 'B' });
		expect(onUpdated).toHaveBeenCalledWith({ body: 'B' });
	});

	test('削除したJSONフィールドの未確定ドラフトは同名で再追加しても復活しない（regression）', () => {
		mount({ tags: ['a'] });
		const textarea = screen.getByLabelText<HTMLTextAreaElement>('tags');

		// 不正なJSONを入力してドラフトを残す
		fireEvent.change(textarea, { target: { value: '["a",' } });
		expect(textarea.classList.contains('fm-editor-error')).toBe(true);

		// tagsフィールドを削除
		invokeCommand(screen.getByRole('button', { name: '×' }));
		expect(screen.queryByLabelText('tags')).toBeNull();

		// 同名のjsonフィールドを再追加
		invokeCommand(screen.getByRole('button', { name: '+ 追加' }));
		fireEvent.change(screen.getByLabelText('キー名'), { target: { value: 'tags' } });
		fireEvent.change(screen.getByLabelText('型'), { target: { value: 'json' } });
		act(() => {
			fireEvent.submit(
				screen.getByLabelText('キー名').closest('form') as HTMLFormElement,
			);
		});

		const newTextarea = screen.getByLabelText<HTMLTextAreaElement>('tags');
		// 古い（無効な）ドラフト文字列ではなく、新フィールドの既定値が出る
		expect(newTextarea.value).toBe('[]');
		expect(newTextarea.classList.contains('fm-editor-error')).toBe(false);
	});
});

/**
 * `client` プロジェクトはブラウザのタイムゾーンを UTC-10 にしている（理由は
 * vitest.config.ts の `client` の `timezoneId`）
 */
describe('日付フィールド', () => {
	afterEach(() => {
		vi.useRealTimers();
	});

	/**
	 * 「+ 追加」のダイアログで日付フィールドを足す
	 * @param key - キー名
	 */
	function addDateField(key: string) {
		invokeCommand(screen.getByRole('button', { name: '+ 追加' }));
		const keyInput = screen.getByLabelText('キー名');
		fireEvent.change(keyInput, { target: { value: key } });
		fireEvent.change(screen.getByLabelText('型'), { target: { value: 'date' } });
		act(() => {
			fireEvent.submit(keyInput.closest('form') as HTMLFormElement);
		});
	}

	/**
	 * Front Matter 付きの文書を core の parseFrontMatter で読み、local と同じく
	 * JSON を通してマウントする
	 * @param yaml - Front Matter の YAML（行の配列）
	 */
	async function mountFromYaml(...yaml: string[]) {
		const json = await commands.parseFrontMatterAsJson(
			['---', ...yaml, '---', '<p>本文</p>'].join('\n'),
		);
		return mount(JSON.parse(json) as Record<string, unknown>);
	}

	test('テストのブラウザはUTC-10で動いている', () => {
		expect(new Date('2026-11-09T02:00:00Z').getTimezoneOffset()).toBe(600);
	});

	describe('新しいフィールドの既定値', () => {
		test('追加した日付フィールドの既定値はローカルの今日になる', () => {
			vi.useFakeTimers({ toFake: ['Date'] });
			// UTC では 2026-11-09、ローカル（UTC-10）では 2026-11-08 16:00
			vi.setSystemTime(new Date('2026-11-09T02:00:00Z'));
			const onUpdated = vi.fn();
			const handle = mount({}, onUpdated);

			addDateField('published');

			expect(handle.getData()).toEqual({ published: '2026-11-08' });
			expect(onUpdated).toHaveBeenCalledWith({ published: '2026-11-08' });
			expect(getField('published').value).toBe('2026-11-08');
		});

		test('ローカルの日付の変わり目の直後も、ローカルの今日になる', () => {
			vi.useFakeTimers({ toFake: ['Date'] });
			// ローカル（UTC-10）では 2026-11-09 00:00、UTC では 2026-11-09 10:00
			vi.setSystemTime(new Date('2026-11-09T10:00:00Z'));
			const handle = mount({});

			addDateField('published');

			expect(handle.getData()).toEqual({ published: '2026-11-09' });
		});

		test('1桁の月と日は0で埋める', () => {
			vi.useFakeTimers({ toFake: ['Date'] });
			// ローカル（UTC-10）では 2026-03-04 16:00
			vi.setSystemTime(new Date('2026-03-05T02:00:00Z'));
			const handle = mount({});

			addDateField('published');

			expect(handle.getData()).toEqual({ published: '2026-03-04' });
		});
	});

	describe('既存の値の表示', () => {
		test.each([
			['日付だけ', '2026-01-15'],
			['タイムゾーンの無い日時（T 区切り）', '2026-01-15T23:30:00'],
			['タイムゾーンの無い日時（小文字の t 区切り）', '2026-01-15t23:30:00'],
			['タイムゾーンの無い日時（空白区切り）', '2026-01-15 23:30:00'],
			['秒の無い日時', '2026-01-15T23:30'],
			['小数の秒とコロンの無いオフセットの日時', '2026-01-15T23:30:00.5+0900'],
			['UTC の日時', '2026-01-15T03:00:00Z'],
			['UTC 午前 0 時の日時（local が YAML の日付を渡す形）', '2026-01-15T00:00:00.000Z'],
			['東のオフセット付きの日時（UTC では前日）', '2026-01-15T03:00:00+09:00'],
			['西のオフセット付きの日時（UTC では翌日）', '2026-01-15T23:00:00-05:00'],
		])('%sの文字列は、書かれた日付を表示する', (_, value) => {
			const handle = mount({ date: value });

			expect(getField('date').type).toBe('date');
			expect(getField('date').value).toBe('2026-01-15');
			// 触らなければ値は変わらない
			expect(handle.getData()).toEqual({ date: value });
		});

		test('閏日は日付として表示する', () => {
			mount({ date: '2028-02-29' });

			expect(getField('date').type).toBe('date');
			expect(getField('date').value).toBe('2028-02-29');
		});

		test.each([
			['実在しない日付', '2026-02-30'],
			['日付の後ろに時刻以外が続く文字列', '2026-01-15 締切'],
			['時刻の後ろにほかの文字が続く文字列', '2026-01-15 10:00 締切'],
			['時刻として成り立たない文字列', '2026-01-15T99:99:00'],
			['日付の形でない文字列', 'next week'],
		])('%sはテキストとして表示する', (_, value) => {
			mount({ date: value });

			expect(getField('date').type).toBe('text');
			expect(getField('date').value).toBe(value);
		});

		test.each([
			['UTC 午前 0 時（YAML の日付から作った Date）', '2026-01-15T00:00:00Z'],
			['ローカルでは前日になる時刻', '2026-01-15T05:00:00Z'],
			['UTC の日付の終わり', '2026-01-15T23:59:59Z'],
		])('Dateは、UTCの日付部分を表示する: %s', (_, iso) => {
			mount({ date: new Date(iso) });

			expect(getField('date').type).toBe('date');
			expect(getField('date').value).toBe('2026-01-15');
		});

		test('不正なDateは未入力として表示する', () => {
			mount({ date: new Date('invalid') });

			expect(getField('date').value).toBe('');
		});
	});

	describe('日付を選び直す', () => {
		test('日付だけの値は、選んだ日付になる', () => {
			const handle = mount({ date: '2026-01-15' });

			fireEvent.change(getField('date'), { target: { value: '2026-12-31' } });

			expect(handle.getData()).toEqual({ date: '2026-12-31' });
			expect(getField('date').value).toBe('2026-12-31');
		});

		test('UTC午前0時の日時（YAMLの日付）は、選んだ日付だけになる', () => {
			const handle = mount({ date: '2026-01-15T00:00:00.000Z' });

			fireEvent.change(getField('date'), { target: { value: '2026-12-31' } });

			expect(handle.getData()).toEqual({ date: '2026-12-31' });
		});

		test('ミリ秒の無いUTC午前0時の日時は、利用者が書いた日時として時刻を残す', () => {
			const handle = mount({ date: '2026-01-15T00:00:00Z' });

			fireEvent.change(getField('date'), { target: { value: '2026-12-31' } });

			expect(handle.getData()).toEqual({ date: '2026-12-31T00:00:00Z' });
		});

		test.each([
			[
				'タイムゾーンの無い日時（T 区切り）',
				'2026-01-15T23:30:00',
				'2026-12-31T23:30:00',
			],
			[
				'タイムゾーンの無い日時（小文字の t 区切り）',
				'2026-01-15t23:30:00',
				'2026-12-31t23:30:00',
			],
			[
				'タイムゾーンの無い日時（空白区切り）',
				'2026-01-15 23:30:00',
				'2026-12-31 23:30:00',
			],
			['UTC の日時', '2026-01-15T03:00:00.000Z', '2026-12-31T03:00:00.000Z'],
			['オフセット付きの日時', '2026-01-15T03:00:00+09:00', '2026-12-31T03:00:00+09:00'],
		])('%sは、時刻とタイムゾーンを残して日付だけを差し替える', (_, value, expected) => {
			const handle = mount({ date: value });

			fireEvent.change(getField('date'), { target: { value: '2026-12-31' } });

			expect(handle.getData()).toEqual({ date: expected });
			expect(getField('date').value).toBe('2026-12-31');
		});

		test('Dateは、UTCの時刻を残して日付だけを差し替える', () => {
			const handle = mount({ date: new Date('2026-01-15T05:00:00Z') });

			fireEvent.change(getField('date'), { target: { value: '2026-12-31' } });

			expect(handle.getData()).toEqual({ date: new Date('2026-12-31T05:00:00Z') });
			expect(getField('date').value).toBe('2026-12-31');
		});

		test('不正なDateは、選んだ日付になる', () => {
			const handle = mount({ date: new Date('invalid') });

			fireEvent.change(getField('date'), { target: { value: '2026-12-31' } });

			expect(handle.getData()).toEqual({ date: '2026-12-31' });
		});

		test.each([
			['日時の文字列', '2026-01-15T23:30:00'],
			['Date', new Date('2026-01-15T05:00:00Z')],
		])('5桁の年を選ぶと、%sでも選んだ値になる', (_, value) => {
			const handle = mount({ date: value });

			fireEvent.change(getField('date'), { target: { value: '20260-01-01' } });

			expect(handle.getData()).toEqual({ date: '20260-01-01' });
		});

		test('日付を消すと、時刻付きの値も空になる', () => {
			const handle = mount({ date: '2026-01-15T23:30:00' });

			fireEvent.change(getField('date'), { target: { value: '' } });

			expect(handle.getData()).toEqual({ date: '' });
		});

		test('2回選び直しても、時刻は残る', () => {
			const handle = mount({ date: '2026-01-15T23:30:00' });

			fireEvent.change(getField('date'), { target: { value: '2026-12-31' } });
			fireEvent.change(getField('date'), { target: { value: '2027-02-01' } });

			expect(handle.getData()).toEqual({ date: '2027-02-01T23:30:00' });
		});
	});

	describe('local と同じ経路（core で読み、JSON を通す）', () => {
		test('YAMLの日付と日時は、ファイルの日付で表示される', async () => {
			await mountFromYaml(
				'date: 2026-01-15',
				'local: 2026-01-15T23:30:00',
				'spaced: 2026-01-15 23:30:00',
				'utc: 2026-01-15T03:00:00Z',
				"quoted: '2026-01-15'",
			);

			const keys = ['date', 'local', 'spaced', 'utc', 'quoted'];
			expect(Object.fromEntries(keys.map((key) => [key, getField(key).value]))).toEqual({
				date: '2026-01-15',
				local: '2026-01-15',
				spaced: '2026-01-15',
				utc: '2026-01-15',
				quoted: '2026-01-15',
			});
		});

		test('YAMLの日付を選び直すと、選んだ日付だけになる', async () => {
			const handle = await mountFromYaml('date: 2026-01-15');

			fireEvent.change(getField('date'), { target: { value: '2026-12-31' } });

			expect(handle.getData()).toEqual({ date: '2026-12-31' });
		});

		test('オフセット付きのYAMLの日時は、UTCの日付で表示される', async () => {
			// gray-matter が Date にした時点でオフセットが失われるため
			await mountFromYaml('updated: 2026-01-15T03:00:00+09:00');

			expect(getField('updated').value).toBe('2026-01-14');
		});

		test('UTC午前0時ちょうどのYAMLの日時は、選び直すと日付だけになる', async () => {
			// YAML の日付と同じ値で届くので、区別できない
			const handle = await mountFromYaml('updated: 2026-01-15T00:00:00');

			fireEvent.change(getField('updated'), { target: { value: '2026-12-31' } });

			expect(handle.getData()).toEqual({ updated: '2026-12-31' });
		});

		test('YAMLの日時を選び直すと、時刻が残る', async () => {
			const handle = await mountFromYaml('updated: 2026-01-15T23:30:00');

			fireEvent.change(getField('updated'), { target: { value: '2026-12-31' } });

			expect(handle.getData()).toEqual({ updated: '2026-12-31T23:30:00.000Z' });
		});
	});
});

describe('FrontMatterStore', () => {
	test('getDataは初期データをフィールド一覧から再構成した値を返す', () => {
		const store = new FrontMatterStore({ title: 'A', count: 1 });
		expect(store.getData()).toEqual({ title: 'A', count: 1 });
	});

	test('setFieldsで購読者へ通知し、getData/getSnapshotが更新後の値を返す', () => {
		const store = new FrontMatterStore({ title: 'A' });
		const listener = vi.fn();
		store.subscribe(listener);

		store.setFields([{ key: 'title', type: 'text', value: 'B' }]);

		expect(listener).toHaveBeenCalledTimes(1);
		expect(store.getData()).toEqual({ title: 'B' });
		expect(store.getSnapshot()).toEqual([{ key: 'title', type: 'text', value: 'B' }]);
	});

	test('subscribeの戻り値を呼ぶとその購読者だけ解除される', () => {
		const store = new FrontMatterStore({});
		const listenerA = vi.fn();
		const listenerB = vi.fn();
		const unsubscribeA = store.subscribe(listenerA);
		store.subscribe(listenerB);

		unsubscribeA();
		store.setFields([]);

		expect(listenerA).not.toHaveBeenCalled();
		expect(listenerB).toHaveBeenCalledTimes(1);
	});
});

describe('handle', () => {
	test('hasFrontMatter時はgetOriginalFrontMatterが元のJSON文字列を返す', () => {
		const handle = mount({ title: 'A' }, undefined, true);
		expect(handle.getOriginalFrontMatter()).toBe(JSON.stringify({ title: 'A' }));
	});

	test('Front Matterが元から無い場合はgetOriginalFrontMatterがundefined', () => {
		const handle = mount({}, undefined, false);
		expect(handle.getOriginalFrontMatter()).toBeUndefined();
	});
});
