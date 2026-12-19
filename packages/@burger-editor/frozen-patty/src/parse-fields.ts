import type { FieldDefinition } from './types.js';

import { camelCase } from '@burger-editor/utils';

const cache = new Map<string, FieldDefinition[]>();

/**
 *
 * @param query
 */
export function parseFields(query: string): readonly FieldDefinition[] {
	const cached = cache.get(query);
	if (cached) {
		return cached;
	}

	const fields = query.split(',');
	const result = fields.map(parseField);
	cache.set(query, result);
	return result;
}

/**
 *
 * @param field
 */
function parseField(field: string): FieldDefinition {
	field = field.trim().toLowerCase();
	if (!field) {
		throw new Error('Field name is empty.');
	}
	let [
		fieldName,
		propName,
		// eslint-disable-next-line prefer-const
		type,
		// eslint-disable-next-line prefer-const
		...rest
	] = field.split(':') as [string | null, string | null, string | undefined, ...string[]];
	if (rest.length > 0) {
		throw new Error('Invalid field format.');
	}
	propName = propName?.trim() || '';
	fieldName = fieldName?.trim() || propName || field;

	if (type === undefined) {
		return {
			fieldName: camelCase(fieldName),
			propName,
		};
	}
	// 型の指定は、属性の値を文字列のまま読む `string` だけ。読み方の分からない
	// 指定は、黙って変換せずに誤りとして知らせる
	if (type.trim() !== 'string' || !propName) {
		throw new Error(`Invalid field type "${type}".`);
	}
	return {
		fieldName: camelCase(fieldName),
		propName,
		type: 'string',
	};
}
