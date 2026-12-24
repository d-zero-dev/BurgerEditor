import { describe, expect, test } from 'vitest';

import { withWrittenContent, writtenContentOf } from './written-content.js';

describe('writtenContentOf', () => {
	test('reads what was attached to the result, without changing its JSON', () => {
		const result = withWrittenContent({ path: 'a.html' }, '<p>a</p>');

		expect(writtenContentOf(result)).toBe('<p>a</p>');
		expect(JSON.stringify(result)).toBe('{"path":"a.html"}');
	});

	test('throws for a result nothing was attached to', () => {
		expect(() => writtenContentOf({ path: 'a.html' })).toThrow(
			'did not report what it wrote',
		);
	});
});
