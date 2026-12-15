/* @jsxImportSource react */
import type { ReactNode } from 'react';

import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';

import { useCommand } from '../use-command.js';

/**
 * Supported field types for Front Matter editor
 */
type FieldType = 'text' | 'number' | 'boolean' | 'date' | 'json';

/**
 * Field definition for Front Matter
 */
export interface FieldDefinition {
	readonly key: string;
	readonly type: FieldType;
	readonly value: unknown;
}

/**
 * Owns the Front Matter field list — the actual data, as opposed to the
 * view's own UI-only state (add-dialog-open, in-progress JSON drafts).
 * Whether the panel is open is not part of this store.
 * `createFrontMatterEditor`'s handle reads `getData()`/
 * `getSnapshot()` directly and subscribes to be notified of changes,
 * instead of a mutable closure variable updated from inside a React
 * callback — the handle has no other way to read React state from
 * outside React.
 * @example
 * ```ts
 * const store = new FrontMatterStore({ title: 'A' });
 * store.subscribe(() => console.log(store.getData()));
 * store.setFields([{ key: 'title', type: 'text', value: 'B' }]);
 * ```
 */
export class FrontMatterStore {
	readonly getSnapshot = (): readonly FieldDefinition[] => this.#fields;
	readonly subscribe = (listener: () => void): (() => void) => {
		this.#listeners.add(listener);
		return () => {
			this.#listeners.delete(listener);
		};
	};
	#fields: readonly FieldDefinition[];
	readonly #listeners = new Set<() => void>();

	constructor(initialData: Record<string, unknown>) {
		this.#fields = parseInitialData(initialData);
	}

	getData(): Record<string, unknown> {
		return toData(this.#fields);
	}

	setFields(next: readonly FieldDefinition[]): void {
		this.#fields = next;
		for (const listener of this.#listeners) {
			listener();
		}
	}
}

/**
 * Options for the Front Matter editor
 */
export interface FrontMatterEditorOptions {
	/** Container element to render the editor */
	readonly container: HTMLElement;
	/**
	 * Initial Front Matter data.
	 *
	 * A string that is a date (`2026-01-15`) or a date followed by a time
	 * (`2026-01-15T03:00:00+09:00`) becomes a date field showing the date
	 * written at its start. A `Date` shows its UTC date part, which is the
	 * date YAML wrote unless the YAML had a UTC offset (the offset is lost
	 * once it is a `Date`). Picking another date keeps the time and the time
	 * zone of the value, except for an ISO string at exactly UTC midnight
	 * (`2026-01-15T00:00:00.000Z`, how a YAML date arrives through JSON),
	 * which is treated as a date: picking stores only `yyyy-mm-dd`. A date
	 * field added in the editor defaults to today's local date.
	 */
	readonly initialData: Record<string, unknown>;
	/** Whether Front Matter originally existed */
	readonly hasFrontMatter: boolean;
	/** Callback when data changes */
	readonly onUpdated?: (data: Record<string, unknown>) => void;
}

/**
 * Handle returned by {@link createFrontMatterEditor}.
 */
export interface FrontMatterEditorHandle extends Disposable {
	/**
	 * Get current Front Matter data
	 */
	getData(): Record<string, unknown>;
	/**
	 * Get original Front Matter string for format preservation
	 */
	getOriginalFrontMatter(): string | undefined;
	/**
	 * Unmount the editor UI.
	 * @deprecated Use a `using` declaration (`[Symbol.dispose]`) instead.
	 */
	unmount(): void;
}

/**
 * Mount the Front Matter editor (a React component) into the given
 * container.
 *
 * The field list is rendered declaratively from React state, so
 * toggling the panel or editing other fields never rebuilds the inputs
 * — focus, caret position and IME composition survive re-renders.
 * @param options - Mount target and initial data
 * @returns A handle exposing the latest data and an unmount function
 * @example
 * ```ts
 * const editor = createFrontMatterEditor({
 * 	container: document.querySelector('.front-matter-editor')!,
 * 	initialData: { title: 'ページ' },
 * 	hasFrontMatter: true,
 * 	onUpdated: (data) => debouncedSave(data),
 * });
 * editor.getData(); // => { title: 'ページ' }
 * ```
 */
export function createFrontMatterEditor(
	options: FrontMatterEditorOptions,
): FrontMatterEditorHandle {
	const store = new FrontMatterStore(options.initialData);
	const originalFrontMatter = options.hasFrontMatter
		? JSON.stringify(options.initialData)
		: undefined;

	// onUpdatedはstoreの変化そのものに反応する — Reactのレンダーサイクルを
	// 経由するコールバックpropではなく、subscribe/getSnapshotの外部ストア
	// 契約だけで完結する
	const unsubscribe = store.subscribe(() => {
		options.onUpdated?.(store.getData());
	});

	const root = createRoot(options.container);
	root.render(<FrontMatterEditorView store={store} />);

	const teardown = () => {
		unsubscribe();
		root.unmount();
	};

	return {
		getData: () => store.getData(),
		getOriginalFrontMatter: () => originalFrontMatter,
		// unmountと[Symbol.dispose]は同じ関数を指す — thisに依存する実装だと
		// 分割代入経由の呼び出しでthisが外れてTypeErrorになるため、
		// 共有クロージャへの参照にしている
		unmount: teardown,
		[Symbol.dispose]: teardown,
	};
}

/**
 * Front Matterの動的フォーム本体。フィールド一覧は`store`（唯一の
 * データソース）から読み、追加ダイアログとJSON下書きはこの見た目だけの
 * UI状態としてローカルに持つ。フィールドの追加と削除は Invoker Commands
 * （`--fm-add-field` / `--fm-delete-field`）で受ける。
 *
 * 開閉は `<details>` の `open` に任せる。Invoker Command と React の
 * state には戻さない。同じ状態をコマンドのハンドラと DOM の属性の両方に
 * 持つと、再レンダーのたびにどちらかがもう一方を上書きする。
 *
 * 「+ 追加」は `summary` の外に置く。`summary` の内容モデルはフレーズ内容
 * で、ボタンを入れると対話要素の入れ子になり、押すとパネルも開閉する。
 * 閉じた `details` の中に置くと、閉じている間はボタンが押せなくなる。
 * 見た目は見出し行の右端だが、DOM 順ではフィールドの後なので、キーボードの
 * 移動順は見出し、フィールド、追加ボタンになる。
 * @param root0
 * @param root0.store
 * @example
 * ```tsx
 * <FrontMatterEditorView store={new FrontMatterStore({ title: 'ページ' })} />
 * ```
 */
export function FrontMatterEditorView({ store }: { readonly store: FrontMatterStore }) {
	const rootId = useId();
	const dialogId = useId();
	const fields = useSyncExternalStore(store.subscribe, store.getSnapshot);
	const [addDialogOpen, setAddDialogOpen] = useState(false);
	// JSONフィールドの未確定テキスト。パースに失敗している間は確定値を
	// 変えずに入力中の文字列を保持する（キーはフィールドkey）
	const [jsonDrafts, setJsonDrafts] = useState<Record<string, string>>({});

	const applyFields = (next: readonly FieldDefinition[]) => {
		store.setFields(next);
	};

	const updateFieldValue = (key: string, value: unknown) => {
		applyFields(fields.map((f) => (f.key === key ? { ...f, value } : f)));
	};

	const rootRef = useCommand<HTMLDivElement>({
		'--fm-add-field': () => {
			setAddDialogOpen(true);
		},
		'--fm-delete-field': (e) => {
			const key = (e.source as HTMLButtonElement | null)?.value;
			if (key == null) {
				return;
			}
			applyFields(fields.filter((f) => f.key !== key));
			// 未確定のJSONドラフトも削除する。残すと同名キーを再追加した
			// ときに古い（無効な場合もある）テキストが復活してしまう
			setJsonDrafts((prev) => {
				const { [key]: _removed, ...rest } = prev;
				return rest;
			});
		},
	});

	const onAddSubmit = (e: React.FormEvent<HTMLFormElement>) => {
		e.preventDefault();
		const formData = new FormData(e.currentTarget);
		const key = String(formData.get('key') ?? '');
		const type = formData.get('type') as FieldType;

		// 既存キーとの重複は黙って拒否する（値の上書き事故を防ぐ）
		if (key && !fields.some((f) => f.key === key)) {
			applyFields([...fields, { key, type, value: getDefaultValue(type) }]);
		}

		setAddDialogOpen(false);
	};

	return (
		<div ref={rootRef} id={rootId} className="fm-editor">
			<details className="fm-editor-details" open>
				<summary className="fm-editor-toggle">Front Matter</summary>
				<div className="fm-editor-fields">
					{fields.length === 0 ? (
						<div className="fm-editor-empty">
							フィールドがありません。「+ 追加」ボタンでフィールドを追加してください。
						</div>
					) : (
						fields.map((field) => (
							<div key={field.key} className="fm-editor-field" data-type={field.type}>
								<label
									className="fm-editor-field-label"
									htmlFor={`${rootId}-field-${field.key}`}>
									{field.key}
								</label>
								<div className="fm-editor-field-input">
									<FieldInput
										field={field}
										inputId={`${rootId}-field-${field.key}`}
										jsonDraft={jsonDrafts[field.key]}
										onValueChange={(value) => updateFieldValue(field.key, value)}
										onJsonDraftChange={(text) => {
											setJsonDrafts((prev) => ({ ...prev, [field.key]: text }));
										}}
									/>
								</div>
								<button
									type="button"
									className="fm-editor-field-delete"
									title="フィールドを削除"
									command="--fm-delete-field"
									commandfor={rootId}
									value={field.key}>
									×
								</button>
							</div>
						))
					)}
				</div>
			</details>
			<button
				type="button"
				className="fm-editor-add"
				title="フィールドを追加"
				command="--fm-add-field"
				commandfor={rootId}>
				{'+ 追加'}
			</button>
			{addDialogOpen ? (
				<AddFieldDialog
					dialogId={dialogId}
					onSubmit={onAddSubmit}
					onClose={() => setAddDialogOpen(false)}
				/>
			) : null}
		</div>
	);
}

/**
 * 型別のcontrolled input
 * @param root0
 * @param root0.field
 * @param root0.inputId
 * @param root0.jsonDraft
 * @param root0.onValueChange
 * @param root0.onJsonDraftChange
 */
function FieldInput({
	field,
	inputId,
	jsonDraft,
	onValueChange,
	onJsonDraftChange,
}: {
	readonly field: FieldDefinition;
	readonly inputId: string;
	readonly jsonDraft: string | undefined;
	readonly onValueChange: (value: unknown) => void;
	readonly onJsonDraftChange: (text: string) => void;
}): ReactNode {
	switch (field.type) {
		case 'boolean': {
			return (
				<input
					id={inputId}
					type="checkbox"
					checked={Boolean(field.value)}
					onChange={(e) => onValueChange(e.currentTarget.checked)}
				/>
			);
		}
		case 'number': {
			return (
				<input
					id={inputId}
					type="number"
					value={field.value == null ? '' : String(field.value)}
					onChange={(e) => {
						onValueChange(
							e.currentTarget.value === '' ? null : Number(e.currentTarget.value),
						);
					}}
				/>
			);
		}
		case 'date': {
			return (
				<input
					id={inputId}
					type="date"
					value={toDateInputValue(field.value)}
					onChange={(e) => onValueChange(replaceDate(field.value, e.currentTarget.value))}
				/>
			);
		}
		case 'json': {
			const text = jsonDraft ?? stringifyJson(field.value);
			return (
				<textarea
					id={inputId}
					rows={3}
					className={isValidJson(text) ? undefined : 'fm-editor-error'}
					value={text}
					onChange={(e) => {
						const nextText = e.currentTarget.value;
						onJsonDraftChange(nextText);
						try {
							onValueChange(JSON.parse(nextText) as unknown);
						} catch {
							// 不正なJSONの間は確定値を変えない（テキストは保持）
						}
					}}
				/>
			);
		}
		default: {
			return (
				<input
					id={inputId}
					type="text"
					value={String(field.value ?? '')}
					onChange={(e) => onValueChange(e.currentTarget.value)}
				/>
			);
		}
	}
}

/**
 * フィールド追加ダイアログ。マウント時にshowModalし、close（キャンセル
 * ボタンの組み込みcloseコマンド / Escキー）でアンマウントされる
 * @param root0
 * @param root0.dialogId
 * @param root0.onSubmit
 * @param root0.onClose
 */
function AddFieldDialog({
	dialogId,
	onSubmit,
	onClose,
}: {
	readonly dialogId: string;
	readonly onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
	readonly onClose: () => void;
}) {
	const dialogRef = useRef<HTMLDialogElement>(null);

	useEffect(() => {
		const dialog = dialogRef.current;
		if (dialog && !dialog.open) {
			dialog.showModal();
		}
	}, []);

	return (
		<dialog ref={dialogRef} className="fm-editor-dialog" id={dialogId} onClose={onClose}>
			<form onSubmit={onSubmit}>
				<h3>フィールドを追加</h3>
				<div className="fm-editor-dialog-field">
					<label htmlFor={`${dialogId}-key`}>キー名</label>
					<input
						type="text"
						id={`${dialogId}-key`}
						name="key"
						required
						placeholder="例: title, author, date"
					/>
				</div>
				<div className="fm-editor-dialog-field">
					<label htmlFor={`${dialogId}-type`}>型</label>
					<select id={`${dialogId}-type`} name="type">
						<option value="text">テキスト</option>
						<option value="number">数値</option>
						<option value="boolean">真偽値</option>
						<option value="date">日付</option>
						<option value="json">JSON（配列/オブジェクト）</option>
					</select>
				</div>
				<div className="fm-editor-dialog-actions">
					<button
						type="button"
						className="fm-editor-dialog-cancel"
						command="close"
						commandfor={dialogId}>
						キャンセル
					</button>
					<button type="submit" className="fm-editor-dialog-submit">
						追加
					</button>
				</div>
			</form>
		</dialog>
	);
}

/**
 * Parse initial data and detect field types
 * @param data
 */
function parseInitialData(data: Record<string, unknown>): FieldDefinition[] {
	return Object.entries(data).map(([key, value]) => ({
		key,
		type: detectType(value),
		value,
	}));
}

/**
 * フィールド一覧をFront Matterデータへ畳み込む
 * @param fields
 */
function toData(fields: readonly FieldDefinition[]): Record<string, unknown> {
	const data: Record<string, unknown> = {};
	for (const field of fields) {
		data[field.key] = field.value;
	}
	return data;
}

/**
 * Detect the type of a value
 * @param value
 */
function detectType(value: unknown): FieldType {
	if (typeof value === 'boolean') {
		return 'boolean';
	}
	if (typeof value === 'number') {
		return 'number';
	}
	if (typeof value === 'string') {
		return leadingCalendarDate(value) === undefined ? 'text' : 'date';
	}
	if (value instanceof Date) {
		return 'date';
	}
	// Arrays and objects
	if (typeof value === 'object' && value !== null) {
		return 'json';
	}
	return 'text';
}

/**
 * Get default value for a type
 * @param type
 */
function getDefaultValue(type: FieldType): unknown {
	switch (type) {
		case 'boolean': {
			return false;
		}
		case 'number': {
			return 0;
		}
		case 'date': {
			return formatLocalDate(new Date());
		}
		case 'json': {
			return [];
		}
		default: {
			return '';
		}
	}
}

/**
 * 日付だけの文字列か、`yyyy-mm-dd` に時刻が続く日時の文字列。日付の部分を取り出す。
 * 時刻は `hh:mm`、`hh:mm:ss`、小数の秒で、後ろに `Z` か `+09:00` のような
 * オフセットが付いてもよい。それ以外の文字が続く文字列（`2026-01-15 10:00 締切`）は
 * 日付ではなくテキストとして扱う。区切りの小文字の `t` と空白は、YAML の timestamp
 * （https://yaml.org/type/timestamp.html）が許す書き方のうちの 2 つ。YAML が許す
 * 1 桁の時やタイムゾーンの前の空白は、JSON を通った値には現れないので扱わない
 */
const LEADING_DATE =
	/^(\d{4}-\d{2}-\d{2})(?:$|[T ](?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d+)?)?(?:Z|[+-](?:[01]\d|2[0-3])(?::?[0-5]\d)?)?$)/i;

/**
 * UTC 午前 0 時ちょうどの ISO 形式の日時。gray-matter（js-yaml）は YAML の日付
 * （`date: 2026-01-15`）を UTC 午前 0 時の `Date` として読み、local はそれを
 * `JSON.stringify` で `2026-01-15T00:00:00.000Z` にしてエディタに渡すので、
 * この形は YAML の日付だったものとして扱う。`JSON.stringify` が作らない形
 * （ミリ秒の無い `2026-01-15T00:00:00Z`）は、利用者が書いた日時として扱う
 */
const UTC_MIDNIGHT = /^\d{4}-\d{2}-\d{2}T00:00:00\.000Z$/;

/**
 * 日付の入力欄の値（`yyyy-mm-dd`）。入力欄は 5 桁以上の年も受け付けるが、
 * その値は先頭の日付として読めないので、元の値に当てはめない
 */
const PICKED_DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * 日付・日時の文字列の、先頭に書かれた実在する日付。日付・日時でなければ `undefined`
 * @param value - 文字列
 */
function leadingCalendarDate(value: string): string | undefined {
	const date = LEADING_DATE.exec(value)?.[1];
	return date !== undefined && isCalendarDate(date) ? date : undefined;
}

/**
 * `<input type="date">` に渡せる `yyyy-mm-dd` へ正規化する。
 * 不正な日付は空文字（未入力）にする
 *
 * 日付・日時の文字列は、先頭に書かれた日付をそのまま表示する。利用者が書いた
 * 日付と一致させるため。`Date` は UTC の日付部分で表示する。YAML は
 * タイムゾーンの無い日付と日時を UTC として扱うので、それらから作られた `Date` の
 * UTC の日付部分は、書かれた日付と一致する。オフセット付きの日時
 * （`2026-01-15T03:00:00+09:00`）から作られた `Date` は、オフセットが失われて
 * いるので、UTC の日付（2026-01-14）になる
 * @param value - Front Matter の値（日付・日時の文字列か `Date`）
 */
function toDateInputValue(value: unknown): string {
	if (typeof value === 'string') {
		return leadingCalendarDate(value) ?? '';
	}
	if (value instanceof Date && !Number.isNaN(value.getTime())) {
		return value.toISOString().split('T')[0] ?? '';
	}
	return '';
}

/**
 * 日付の入力欄で選び直した日付を、元の値に当てはめる。
 *
 * 日付の入力欄は日時の値も表示するので、選んだ `yyyy-mm-dd` で値を置き換えると、
 * 時刻とタイムゾーンが消える。日時の文字列は先頭の日付だけを差し替え、`Date` は
 * UTC の時刻を残して日付を差し替える。UTC 午前 0 時ちょうどの ISO 形式の文字列は、
 * YAML の日付だったもの（{@link UTC_MIDNIGHT}）なので、選んだ日付だけにする。
 * 日付を消したとき、5 桁以上の年を選んだとき、元の値が日付として読めないときは、
 * 選んだ値をそのまま使う。
 * `Date` の年が 4 桁を超える（`toISOString()` が `+010000-…` になる）場合は扱わない
 * @param current - フィールドの今の値
 * @param picked - 入力欄の値（`yyyy-mm-dd` か、消したときは空文字）
 */
function replaceDate(current: unknown, picked: string): unknown {
	if (!PICKED_DATE.test(picked)) {
		return picked;
	}
	if (typeof current === 'string') {
		const date = leadingCalendarDate(current);
		if (date === undefined || UTC_MIDNIGHT.test(current)) {
			return picked;
		}
		return picked + current.slice(date.length);
	}
	if (current instanceof Date && !Number.isNaN(current.getTime())) {
		return new Date(picked + current.toISOString().slice(picked.length));
	}
	return picked;
}

/**
 * `yyyy-mm-dd` が実在する日付か。`2026-02-30` のような日付は `Date` が翌月に
 * 繰り越して解釈することがあるので、UTC の日付として組み直して比べる
 * @param date - `yyyy-mm-dd`
 */
function isCalendarDate(date: string): boolean {
	const parsed = new Date(`${date}T00:00:00Z`);
	return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(date);
}

/**
 * ローカルの年・月・日から `yyyy-mm-dd` を組む。
 * `toISOString()` は UTC の日付を返すため、ローカルの日付とずれる時間帯がある。
 * 渡すのは今日の日付だけなので、4 桁を超える年と負の年は扱わない
 * @param date - ローカルの日付として読む日時
 */
function formatLocalDate(date: Date): string {
	const year = String(date.getFullYear()).padStart(4, '0');
	const month = String(date.getMonth() + 1).padStart(2, '0');
	const day = String(date.getDate()).padStart(2, '0');
	return `${year}-${month}-${day}`;
}

/**
 * @param value
 */
function stringifyJson(value: unknown): string {
	try {
		return JSON.stringify(value, null, 2);
	} catch {
		return String(value);
	}
}

/**
 * @param text
 */
function isValidJson(text: string): boolean {
	try {
		JSON.parse(text);
		return true;
	} catch {
		return false;
	}
}
