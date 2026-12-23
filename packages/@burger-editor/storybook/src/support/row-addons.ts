import type { IBurgerTypeModuleConstructorOption } from '@bge/admin/BgE/BurgerTypeModule.js';

import { Util } from '@bge/admin/BgE.js';

/**
 * イベントの発生元を含む行を返す。
 * @param event
 * @returns 行。見つからなければ `null`
 */
function rowFrom(event: Event) {
	return (event.target as Element | null)?.closest<HTMLTableRowElement>('tr') ?? null;
}

/**
 * 確認のうえで行を削除する。最後の 1 行は削除しない。
 * @param row
 * @param afterRemove 行を取り除いた後に呼ぶ関数
 * @returns 常に `false`
 */
function removeRow(row: HTMLTableRowElement | null, afterRemove = () => {}) {
	if (!row) return false;
	if (row.parentElement?.children.length === 1) {
		alert('全て削除する場合はブロック要素を削除してください');
		return false;
	}
	if (confirm('削除します。よろしいですか？')) {
		const remove = () => {
			row.remove();
			afterRemove();
		};
		if (row.animate) {
			void row
				.animate([{ opacity: 1 }, { opacity: 0 }], 200)
				.finished.then(remove, remove);
		} else {
			remove();
		}
	}
	return false;
}

/**
 * 行と次の行の間で、入力欄の値を入れ替える。
 * @param row
 * @param selectors 入れ替える入力欄のセレクター
 */
function swapValues(row: HTMLTableRowElement | null, selectors: string[]) {
	const next = row?.nextElementSibling;
	if (!row || next?.tagName !== 'TR') {
		alert('対象が見つかりません');
		return;
	}
	for (const selector of selectors) {
		const first = row.querySelector<HTMLInputElement>(selector);
		const second = next.querySelector<HTMLInputElement>(selector);
		if (first && second) [first.value, second.value] = [second.value, first.value];
	}
}

export const gallery: IBurgerTypeModuleConstructorOption = {
	customFunctions: {
		removeRow: (event) => removeRow(rowFrom(event)),
		replaceRow(event) {
			const row = rowFrom(event);
			const next = row?.nextElementSibling;
			swapValues(row, ['[name="bge-path"]', '[name="bge-caption"]']);
			for (const item of [row, next]) {
				const path = item?.querySelector<HTMLInputElement>('[name="bge-path"]')?.value;
				const image = item?.querySelector<HTMLImageElement>('[data-bge="path:src"]');
				if (image && path !== undefined) image.src = path;
			}
			return false;
		},
	},
};

const inputRows = '[data-bge-table-input] tr';
const tableBody = '[data-bge-table-input] tbody';

/**
 * 行の見出しと本文の入力欄に、行番号つきの `name` を付ける。
 * @param row
 * @param index 行番号（0 から）
 */
function nameRow(row: Element, index: number) {
	for (const [part, field] of [
		['th', 'title'],
		['td', 'text'],
	] as const) {
		const input = row.querySelector<HTMLTextAreaElement>(`[data-bge-${field}]`);
		if (input) input.name = `bge-${part}-${index}`;
	}
}

/**
 * すべての行の `name` を、並び順に付け直す。
 * @param root
 */
function renumber(root: Element) {
	for (const [index, row] of [...root.querySelectorAll(inputRows)].entries()) {
		nameRow(row, index);
	}
}

export const table: IBurgerTypeModuleConstructorOption = {
	beforeOpen(editor, _type, data) {
		if (!data) return;
		const base = editor.el.querySelector('[data-bge-table-base] tr');
		const body = editor.el.querySelector(tableBody);
		if (!base || !body) return;
		const count = Object.keys(data).filter((key) => key.startsWith('td-')).length;
		for (let index = 0; index < count; index++) {
			const row = base.cloneNode(true) as Element;
			nameRow(row, index);
			data[`th-${index}`] = Util.br2nl(String(data[`th-${index}`]));
			data[`td-${index}`] = Util.br2nl(String(data[`td-${index}`]));
			body.append(row);
		}
	},
	beforeChange(data, type) {
		const count = Object.keys(data).filter((key) => key.startsWith('td-')).length;
		const body = type.el.querySelector<HTMLTableSectionElement>('tbody');
		body?.replaceChildren();
		for (let index = 0; body && index < count; index++) {
			const row = body.insertRow();
			const heading = row.ownerDocument.createElement('th');
			heading.className = 'bge-type-table__heading';
			heading.dataset.bge = `th-${index}`;
			row.append(heading);
			const text = row.insertCell();
			text.className = 'bge-type-table__text';
			text.dataset.bge = `td-${index}`;
		}
	},
	change(_, type) {
		for (const cell of type.el.querySelectorAll('[data-bge]')) {
			cell.innerHTML = Util.nl2br(cell.innerHTML);
		}
	},
	migrateElement(values, type) {
		const body = type.el.querySelector('tbody');
		const base = body?.querySelector('tr');
		if (!base || !body) return;
		body.replaceChildren();
		for (const key of Object.keys(values)) {
			const match = /^th-(\d+)$/.exec(key);
			if (!match) continue;
			const index = match[1];
			const headings = values[key];
			const text = values[`td-${index}`];
			if (
				headings == null ||
				text == null ||
				Array.isArray(headings) ||
				Array.isArray(text)
			)
				continue;
			const row = base.cloneNode(true) as Element;
			for (const [part, value] of [
				['th', headings],
				['td', text],
			] as const) {
				const cell = row.querySelector<HTMLElement>(`[data-bge^="${part}-"]`);
				const name = `${part}-${index}`;
				const html = Util.nl2br(String(value));
				values[name] = html;
				if (cell) {
					cell.dataset.bge = name;
					cell.innerHTML = html;
				}
			}
			body.append(row);
		}
	},
	customFunctions: {
		addRow(event, editor) {
			const base = editor.el.querySelector('[data-bge-table-base] tr');
			if (base) {
				rowFrom(event)?.after(base.cloneNode(true));
				renumber(editor.el);
			}
			return false;
		},
		removeRow: (event, editor) => removeRow(rowFrom(event), () => renumber(editor.el)),
		replaceRow(event) {
			swapValues(rowFrom(event), ['[data-bge-title]', '[data-bge-text]']);
			return false;
		},
		refreshRow: (_, editor) => renumber(editor.el),
	},
};
