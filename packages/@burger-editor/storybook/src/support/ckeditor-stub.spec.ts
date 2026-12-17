import { beforeEach, describe, expect, test } from 'vitest';

import { CKEDITOR_STUB_NOTE_CLASS, installCkeditorStub } from './ckeditor-stub.js';

let textarea: HTMLTextAreaElement;

beforeEach(() => {
	document.body.innerHTML = '<div><textarea></textarea></div>';
	textarea = document.querySelector('textarea')!;
});

describe('CKEDITOR の代役', () => {
	test('init.js が設定する dtd / config / stylesSet を持つ', () => {
		const stub = installCkeditorStub();
		expect(globalThis).toHaveProperty('CKEDITOR', stub);
		stub.dtd.a.x = 1;
		stub.config.language = 'ja';
		stub.stylesSet.add('s', [1]);
		expect(stub.stylesSet.get('s')).toEqual([1]);
		expect(stub.stylesSet.get('none')).toBeUndefined();
	});

	test('replace は textarea を残し、getData は textarea の値を返す', () => {
		const stub = installCkeditorStub();
		const editor = stub.replace(textarea);
		textarea.value = '<p>x</p>';
		editor.updateElement();
		expect(editor.getData()).toBe('<p>x</p>');
		expect(document.querySelector('textarea')).toBe(textarea);
	});

	test('注記は 1 度だけ出す（ダイアログを開くたびに replace される）', () => {
		const stub = installCkeditorStub();
		stub.replace(textarea);
		stub.replace(textarea);
		expect(document.querySelectorAll(`.${CKEDITOR_STUB_NOTE_CLASS}`)).toHaveLength(1);
	});

	test('何度 replace しても、textarea の style は増え続けない', () => {
		const stub = installCkeditorStub();
		stub.replace(textarea);
		const once = textarea.getAttribute('style');
		stub.replace(textarea);
		stub.replace(textarea);
		expect(textarea.getAttribute('style')).toBe(once);
		expect(textarea.style.minHeight).toBe('24em');
	});
});
