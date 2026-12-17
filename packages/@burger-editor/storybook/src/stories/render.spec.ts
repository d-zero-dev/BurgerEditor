import { describe, expect, test, vi } from 'vitest';

import { loadFixtures, requireBlock } from '../fixtures-loader.js';
import * as mountAdmin from '../mount-admin.js';

import { blockStory } from './block-story.js';
import { adminStory, adminStylesheets } from './render.js';

describe('adminStylesheets', () => {
	test('baserCMS の編集画面と同じ順で、基準の URL からの絶対 URL にする', () => {
		expect(adminStylesheets('http://localhost:6006/iframe.html')).toEqual([
			'http://localhost:6006/admin-theme/css/vendor/bootstrap-4.1.3/bootstrap.css',
			'http://localhost:6006/admin-theme/css/vendor/jquery-ui/jquery-ui.min.css',
			'http://localhost:6006/admin-theme/css/admin/style.css',
			'http://localhost:6006/css/admin/burger_editor.css',
			'http://localhost:6006/css/admin/bc_burger_editor.css',
			'http://localhost:6006/css/bge_style_default.css',
			'http://localhost:6006/css/bge_style.css',
		]);
	});
});

/**
 *
 * @param story
 */
async function play(story: ReturnType<typeof adminStory>) {
	const mount = vi.spyOn(mountAdmin, 'mountAdmin').mockResolvedValue(() => {});
	const canvasElement = document.createElement('div');
	await (story.play as (context: unknown) => Promise<void>)({ canvasElement });
	const [root, , options] = mount.mock.calls.at(-1)!;
	mount.mockRestore();
	return { root, canvasElement, options };
}

describe('adminStory', () => {
	test('既定で下書きあり（下書きの無い画面はブロックのメニューで例外になる）', async () => {
		const { options, root, canvasElement } = await play(adminStory({ name: 'x' }));
		expect(root).toBe(canvasElement);
		expect(options).toMatchObject({ draft: true, waitForStylesheets: true });
		expect(options?.api).toBeDefined();
		expect(options?.stylesheets).toHaveLength(7);
		expect(options).not.toHaveProperty('content');
	});

	test('コンテンツと下書きを渡せる', async () => {
		const { options } = await play(adminStory({ content: '<div></div>', draft: false }));
		expect(options).toMatchObject({ content: '<div></div>', draft: false });
	});

	test('名前を渡さなければ、story の name を持たない', () => {
		expect(adminStory({})).not.toHaveProperty('name');
		expect(adminStory({ name: 'n' })).toHaveProperty('name', 'n');
	});
});

describe('blockStory', () => {
	test('ブロックのテンプレートをコンテンツにする', async () => {
		const story = blockStory('hr', '区切り線');
		expect(story.name).toBe('区切り線');
		const { options } = await play(story);
		expect(options?.content).toBe(requireBlock(loadFixtures(), 'hr'));
	});

	test('無いブロックは例外', () => {
		expect(() => blockStory('no-such-block', 'x')).toThrow(
			/block "no-such-block" is not found/,
		);
		expect(() => blockStory('toString', 'x')).toThrow(/is not found/);
	});
});
