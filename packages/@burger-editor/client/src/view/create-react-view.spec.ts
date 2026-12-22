import type { EditableAreaHostContext } from '@burger-editor/core';

import { BurgerEditorEngine, UIStateStore } from '@burger-editor/core';
import { act } from 'react';
import { test, expect, afterEach, onTestFinished, vi } from 'vitest';

import { suppressConsoleErrors } from '../testing/suppress-console-error.js';

import { createReactView } from './create-react-view.js';

// createAreaHost()は、iframeへのdocument.write→load完了という「Reactの外で
// 起きる本物のブラウザ非同期」を経てPromiseを解決する。この解決を`act()`で
// 包むと（iframeのload完了をReactのスケジューラが握っている間ブロックして
// しまい）テストがハングする — act()は「Reactが起こす更新」を対象にした
// 仕組みで、iframeのload自体はその対象外であるため、ここは意図的にact()で
// 包まない。その結果として出る"not wrapped in act(...)"警告は既知のfalse
// positiveなので、このファイルに限定してテスト出力のノイズとしてのみ抑制
// する（実際の更新の反映漏れではないことは、この直後のexpectがDOMの実際の
// 状態を検証していることで担保されている）
suppressConsoleErrors(['was not wrapped in act(...)']);

afterEach(() => {
	document.body.innerHTML = '';
});

/**
 * createAreaHostが要求する最小限のコンテキストを組み立てる
 */
function createContext(): EditableAreaHostContext {
	const viewArea = document.createElement('div');
	document.body.append(viewArea);
	const el = document.createElement('div');
	document.body.append(el);
	const engine = {
		el,
		viewArea,
		uiState: new UIStateStore(),
		commandBus: { createReceiver: vi.fn(), receiverId: 'bge-command-bus-test' },
		getEditableContent: () => null,
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
	} as any as BurgerEditorEngine;

	return {
		type: 'main',
		engine,
		initialContent: '',
		stylesheets: [],
		classList: [],
	};
}

test('createAreaHostはviewArea配下にマウントしcontainerElementを持つhostを解決する', async () => {
	const view = createReactView();
	const context = createContext();

	const host = await view.createAreaHost(context);

	// containerElementはEditableAreaViewがiframe文書内に生成するため、
	// viewArea自体（親文書）からは直接containsできない。iframeが
	// viewArea配下にマウントされ、その文書内にcontainerElementが
	// あることを検証する
	expect(context.engine.viewArea.children.length).toBe(1);
	const iframe = context.engine.viewArea.querySelector('iframe');
	expect(iframe?.contentDocument?.contains(host.containerElement)).toBe(true);
});

test('単一rootがengine.el配下に1つだけ作られ、複数エリアで共有される', async () => {
	const view = createReactView();
	const mainContext = createContext();
	const draftContext = {
		...createContext(),
		type: 'draft' as const,
		engine: mainContext.engine,
	};

	await view.createAreaHost(mainContext);
	await view.createAreaHost(draftContext);

	// エリアごとのポータル先divはviewArea配下に1つずつ（2エリア分=2）
	expect(mainContext.engine.viewArea.children.length).toBe(2);
	// 実際のReact rootのマウント先はengine.el配下に1つだけ（areaで増えない）
	expect(mainContext.engine.el.children.length).toBe(1);
});

test('mountChromeは同じrootへ追加のUIを描画する', async () => {
	const view = createReactView();
	const context = createContext();
	await view.createAreaHost(context);

	act(() => {
		view.mountChrome('chrome-marker');
	});

	// chromeはengine.el配下のroot要素の直接の子として描画される（
	// エリアはviewAreaへportalされるため、ここには現れない）
	const rootHost = context.engine.el.firstElementChild;
	expect(rootHost?.textContent).toContain('chrome-marker');
});

test('destroy()はReact rootのunmountに加えてマウント用の<div>自体も取り除く（regression）', async () => {
	const view = createReactView();
	const context = createContext();
	await view.createAreaHost(context);

	// createAreaHostがviewArea配下に追加したポータル先div
	const mountEl = context.engine.viewArea.firstElementChild;
	expect(mountEl).not.toBeNull();
	// engine.el配下に追加されたReact root本体のマウント先
	const rootHost = context.engine.el.firstElementChild;
	expect(rootHost).not.toBeNull();

	act(() => {
		view.destroy();
	});

	// unmountだけではmountEl自体はDOMに残る。destroy()はそれ自体も
	// 除去しなければならない — 放置するとcleanUp()を繰り返すたびに
	// 空のdivがviewArea/engine.el配下に積み重なる
	expect(context.engine.viewArea.contains(mountEl)).toBe(false);
	expect(context.engine.viewArea.children.length).toBe(0);
	expect(context.engine.el.contains(rootHost)).toBe(false);
	expect(context.engine.el.children.length).toBe(0);
});

test('destroy()はオブジェクトから分割代入して単独で呼び出しても動作する（thisバインディング回帰）', async () => {
	const view = createReactView();
	const context = createContext();
	await view.createAreaHost(context);
	const mountEl = context.engine.viewArea.firstElementChild;

	// `const { destroy } = view;` のようにメソッドを取り出すと、
	// thisに依存する実装ではthisが外れてTypeErrorになる
	const { destroy } = view;
	act(() => {
		destroy();
	});

	expect(context.engine.viewArea.contains(mountEl)).toBe(false);
});

test('destroy()を複数エリアぶん呼んでもすべてのマウント要素が除去される', async () => {
	const view = createReactView();
	const mainContext = createContext();
	const draftContext = {
		...createContext(),
		type: 'draft' as const,
		engine: mainContext.engine,
	};

	await view.createAreaHost(mainContext);
	await view.createAreaHost(draftContext);
	expect(mainContext.engine.viewArea.children.length).toBe(2);

	act(() => {
		view.destroy();
	});

	expect(mainContext.engine.viewArea.children.length).toBe(0);
	expect(mainContext.engine.el.children.length).toBe(0);
});

test('エンジンが挿入したブロックは、途中の高さを通って展開される', async () => {
	document.body.innerHTML = '<div id="engine-root"></div>';
	const engine = await BurgerEditorEngine.new({
		root: '#engine-root',
		config: {
			classList: [],
			stylesheets: [],
			sampleImagePath: '/img/sample.png',
			sampleFilePath: '/pdf/sample.pdf',
			googleMapsApiKey: null,
		},
		items: {
			box: {
				name: 'box',
				version: '1.0.0',
				template: '<div style="height: 200px"></div>',
				style: '',
			},
		},
		catalog: {},
		generalCSS: '',
		initialContents: '',
		view: createReactView(),
	});
	onTestFinished(() => {
		act(() => engine[Symbol.dispose]());
	});
	const { containerElement } = engine.content;

	engine.content.insertionPoint.set(null, false);
	const added = engine.addBlock({ name: 'box', containerProps: {}, items: [['box']] });
	const animation = await vi.waitFor(() => {
		const [running] = containerElement.getAnimations({ subtree: true });
		if (!running) {
			throw new Error('展開アニメーションがまだ始まっていない');
		}
		return running;
	});
	animation.pause();
	animation.currentTime = 200;
	const marker = containerElement.firstElementChild!;
	const halfwayHeight = marker.getBoundingClientRect().height;
	const blockHeight = marker.firstElementChild!.getBoundingClientRect().height;
	animation.finish();
	await added;

	// マーカーの目印（core）と、補間を許可するCSS（EditableAreaView）が指す値が
	// ずれると補間されず、途中の高さは0かブロックの高さのどちらかになる
	expect(blockHeight).toBeGreaterThanOrEqual(200);
	expect(halfwayHeight).toBeGreaterThan(0);
	expect(halfwayHeight).toBeLessThan(blockHeight);
	expect(engine.getLiveBlocks()).toHaveLength(1);
	expect(marker.isConnected).toBe(false);
});
