import type {
	BurgerEditorEngine,
	EditableAreaHost,
	EditableAreaType,
} from '@burger-editor/core';

import { UIStateStore } from '@burger-editor/core';
import { cleanup, fireEvent } from '@testing-library/react';
import { act } from 'react';
import { test, expect, afterEach, beforeEach, onTestFinished, vi } from 'vitest';
import { commands } from 'vitest/browser';

import { animateInsertion } from '../animate-insertion.js';
import { BLOCK_SWAP_VIEW_TRANSITION_CSS } from '../block-swap-view-transition-css.js';
import { createMockEngine as createBaseMockEngine } from '../testing/create-mock-engine.js';
import { renderWithEngine } from '../testing/render-with-engine.js';

import { EditableAreaView } from './editable-area-view.js';

// 実際のResizeObserverでは発火タイミングを制御できないため、
// observe/disconnectの配線そのものを検証するための最小スタブを差し込む

class ResizeObserverStub {
	disconnect = vi.fn();
	observe = vi.fn();
	unobserve = vi.fn();
	readonly callback: ResizeObserverCallback;
	constructor(callback: ResizeObserverCallback) {
		this.callback = callback;
		ResizeObserverStub.instances.push(this);
	}
	static instances: ResizeObserverStub[] = [];
}

beforeEach(() => {
	ResizeObserverStub.instances = [];
	vi.stubGlobal('ResizeObserver', ResizeObserverStub);
});

afterEach(() => {
	cleanup();
	vi.unstubAllGlobals(); // cspell:disable-line
});

/**
 * EditableAreaViewの描画に必要な最小のengineモック。uiStateは実物を使う。
 * `replaceContents`はコンテンツの内部状態を書き換えないため、テスト側で
 * `getContentsAsString`が返す値を差し替えて「保存後の正規化結果」を模す
 * @param contents - getEditableContentが返すコンテンツモック
 * @param contents.getContentsAsString
 * @param contents.replaceContents
 */
function createMockEngine(contents?: {
	getContentsAsString?: () => string;
	replaceContents?: (html: string) => Promise<void>;
}) {
	const uiState = new UIStateStore();
	const content = {
		getContentsAsString: contents?.getContentsAsString ?? (() => ''),
		replaceContents:
			contents?.replaceContents ?? vi.fn().mockImplementation(() => Promise.resolve()),
	};
	const save = vi.fn();
	return createBaseMockEngine({
		uiState,
		save,
		get isProcessed() {
			return uiState.getSnapshot().processing;
		},
		clearCurrentBlock: vi.fn(),
		commandBus: { createReceiver: vi.fn(), receiverId: 'bge-command-bus-test' },
		getEditableContent: () => content,
		// 実物のengine.commitSourceEditと同じ挙動（replaceContents→save）を
		// 最小限で再現する
		commitSourceEdit: async (_type: unknown, html: string) => {
			await content.replaceContents(html);
			save();
		},
	});
}

/**
 * EditableAreaViewをレンダリングしてhostの解決を待つ
 * @param engine - engineモック
 * @param type - エリア種別
 * @param initialContent - 初期コンテンツ
 */
function renderView(
	engine: BurgerEditorEngine,
	type: EditableAreaType = 'main',
	initialContent = '',
) {
	let host: EditableAreaHost | null = null;
	const utils = renderWithEngine(
		engine,
		<EditableAreaView
			type={type}
			initialContent={initialContent}
			stylesheets={[]}
			classList={['bge-contents']}
			onReady={(h) => {
				host = h;
			}}
		/>,
	);
	// onReadyはiframeのrefコールバック（commit時）に同期で呼ばれる
	expect(host).not.toBeNull();
	return { ...utils, host: host as unknown as EditableAreaHost };
}

/**
 * 高さ200pxのブロックを包んだ挿入マーカーを置く
 * @param containerElement - マーカーを置く要素
 */
function mountInsertPoint(containerElement: HTMLElement) {
	const marker = document.createElement('div');
	marker.dataset.bgeComponent = 'insert-point';
	marker.innerHTML = '<div style="height: 200px"></div>';
	containerElement.append(marker);
	return marker;
}

test('iframe文書内にコンテンツコンテナを構築してhostを解決する', () => {
	const engine = createMockEngine();
	const { host, container } = renderView(engine, 'main', '<p>hello</p>');

	expect(host.containerElement.id).toBe('bge-editable-area');
	expect(host.containerElement.dataset.bgeComponent).toBe('editable-area');
	expect(host.containerElement.classList.contains('bge-contents')).toBe(true);
	expect(typeof host.animateInsertion).toBe('function');

	const iframe = container.querySelector('iframe');
	expect(iframe?.contentDocument?.body.contains(host.containerElement)).toBe(true);
	expect(engine.commandBus.createReceiver).toHaveBeenCalledWith(
		iframe?.contentDocument?.body,
	);
});

test('iframe文書に注入するblock-menuスタイルが包含ブロックを作らない', () => {
	const engine = createMockEngine();
	const { container } = renderView(engine, 'main', '<p>hello</p>');

	const iframe = container.querySelector('iframe');
	const styleText = [...(iframe?.contentDocument?.head.querySelectorAll('style') ?? [])]
		.map((el) => el.textContent)
		.join('\n');

	// BlockMenuView は CSS アンカーでブロックを参照する。包む要素が
	// position: absolute などの包含ブロックを作るとアンカーが解決できない。
	expect(styleText).toMatch(
		/\[data-bge-component='block-menu'\]\s*\{[^}]*position:\s*static;/,
	);
});

test('iframe文書にブロック入れ替え用のView Transitionスタイルを注入する', () => {
	const engine = createMockEngine();
	const { container } = renderView(engine, 'main', '<p>hello</p>');

	const iframe = container.querySelector('iframe');
	const styleText = [...(iframe?.contentDocument?.head.querySelectorAll('style') ?? [])]
		.map((el) => el.textContent)
		.join('\n');

	expect(styleText).toContain(BLOCK_SWAP_VIEW_TRANSITION_CSS);
});

test('挿入マーカーは途中の高さを通って中身の高さまで伸びる', async () => {
	const { host } = renderView(createMockEngine());
	const marker = mountInsertPoint(host.containerElement);

	const inserted = host.animateInsertion!(marker);
	const animation = marker.getAnimations().at(0)!;
	animation.pause();
	animation.currentTime = 200;
	const halfwayHeight = marker.getBoundingClientRect().height;
	animation.finish();
	await inserted;

	// easeは、時間の半分で進行度が約0.802になる。補間されないと、途中の高さは
	// 0か200のどちらかになる
	expect(halfwayHeight).toBeCloseTo(160.5, 0);
	expect(marker.getBoundingClientRect().height).toBe(200);
});

test('補間を許可しない文書では、挿入マーカーは途中の高さを通らずに伸びて完了する', async () => {
	const marker = mountInsertPoint(document.body);
	onTestFinished(() => marker.remove());

	const inserted = animateInsertion(marker);
	const animation = marker.getAnimations().at(0)!;
	animation.pause();
	const heightAt = (currentTime: number) => {
		animation.currentTime = currentTime;
		return marker.getBoundingClientRect().height;
	};

	// 補間できない値は、進行度0.5（easeでは約117ms）で切り替わる
	expect(heightAt(100)).toBe(0);
	expect(heightAt(200)).toBe(200);

	animation.finish();
	await expect(inserted).resolves.toBeUndefined();
});

test('prefers-reduced-motion: reduceでは挿入マーカーがすぐ中身の高さになる', async () => {
	await commands.emulateMedia({ reducedMotion: 'reduce' });
	onTestFinished(async () => {
		await commands.emulateMedia({ reducedMotion: null });
	});
	const { host } = renderView(createMockEngine());
	const marker = mountInsertPoint(host.containerElement);

	const inserted = host.animateInsertion!(marker);
	expect(marker.getAnimations()).toEqual([]);
	expect(marker.getBoundingClientRect().height).toBe(200);

	await expect(inserted).resolves.toBeUndefined();
});

test('autoへの補間の許可は挿入マーカーの外に広がらない', () => {
	const { host } = renderView(createMockEngine());
	const marker = mountInsertPoint(host.containerElement);

	const interpolateSize = (el: Element) =>
		getComputedStyle(el).getPropertyValue('interpolate-size');

	expect(interpolateSize(marker)).toBe('allow-keywords');
	expect(interpolateSize(host.containerElement)).toBe('numeric-only');
});

test('再レンダリングしてもiframe要素の同一性が保たれる', () => {
	const engine = createMockEngine();
	const { container } = renderView(engine);
	const iframeBefore = container.querySelector('iframe');

	// uiState経由の状態変化で再レンダリングを起こす
	act(() => {
		engine.uiState.setProcessing(true);
	});
	act(() => {
		engine.uiState.setProcessing(false);
	});

	const iframeAfter = container.querySelector('iframe');
	expect(iframeAfter).toBe(iframeBefore);
});

test('ソースモード切替でtextareaとiframeの表示が反転しモード属性が変わる', () => {
	const engine = createMockEngine({ getContentsAsString: () => '<p>current</p>' });
	const { container } = renderView(engine, 'main');

	const wrapper = container.firstElementChild as HTMLElement;
	const textarea = container.querySelector('textarea') as HTMLTextAreaElement;
	const iframe = container.querySelector('iframe') as HTMLIFrameElement;

	expect(wrapper.dataset.bgeComponentMode).toBe('visual');
	expect(textarea.hidden).toBe(true);
	expect(textarea.disabled).toBe(true);
	expect(iframe.hidden).toBe(false);

	act(() => {
		engine.uiState.setSourceMode('main', true);
	});

	expect(wrapper.dataset.bgeComponentMode).toBe('source');
	expect(textarea.hidden).toBe(false);
	expect(textarea.disabled).toBe(false);
	expect(iframe.hidden).toBe(true);
	// ソースモード突入時にコンテンツから最新HTMLを引き直す
	expect(textarea.value).toBe('<p>current</p>');
});

test('ソースモードを抜けるとtextareaの内容がreplaceContentsでコミットされる', async () => {
	const replaceContents = vi.fn().mockImplementation(() => Promise.resolve());
	const engine = createMockEngine({
		getContentsAsString: () => '<p>saved</p>',
		replaceContents,
	});
	const { container } = renderView(engine, 'main');

	act(() => {
		engine.uiState.setSourceMode('main', true);
	});

	const textarea = container.querySelector('textarea') as HTMLTextAreaElement;
	fireEvent.change(textarea, { target: { value: '<p>edited</p>' } });

	act(() => {
		engine.uiState.setSourceMode('main', false);
	});
	await act(async () => {
		await Promise.resolve();
	});

	expect(replaceContents).toHaveBeenCalledWith('<p>edited</p>');
	expect(engine.save).toHaveBeenCalled();
	expect(textarea.value).toBe('<p>saved</p>');
});

test('textareaのblurで編集内容がコンテンツにコミットされる', async () => {
	const replaceContents = vi.fn().mockImplementation(() => Promise.resolve());
	const engine = createMockEngine({
		getContentsAsString: () => '<p>saved</p>',
		replaceContents,
	});
	const { container } = renderView(engine, 'main');

	act(() => {
		engine.uiState.setSourceMode('main', true);
	});

	const textarea = container.querySelector('textarea') as HTMLTextAreaElement;
	fireEvent.change(textarea, { target: { value: '<p>edited</p>' } });
	act(() => {
		fireEvent.blur(textarea);
	});
	await act(async () => {
		await Promise.resolve();
	});

	expect(replaceContents).toHaveBeenCalledWith('<p>edited</p>');
	expect(engine.save).toHaveBeenCalled();
	// コミット後はコンテンツ側で正規化された文字列に揃える
	expect(textarea.value).toBe('<p>saved</p>');
});

test('uiState.activeAreaで自エリアの表示・非表示が切り替わる', () => {
	const engine = createMockEngine();
	const { container } = renderView(engine, 'draft');

	const wrapper = container.firstElementChild as HTMLElement;
	// draftエリアは初期状態（main表示）では隠れている
	expect(wrapper.hidden).toBe(true);

	act(() => {
		engine.uiState.setActiveArea('draft');
	});
	expect(wrapper.hidden).toBe(false);

	act(() => {
		engine.uiState.setActiveArea('main');
	});
	expect(wrapper.hidden).toBe(true);
});

test('初期挿入ボタンは空のときだけ表示されbge:savedで追従する', () => {
	const engine = createMockEngine();
	const { container } = renderView(engine, 'main', '');

	const iframe = container.querySelector('iframe') as HTMLIFrameElement;
	const button = iframe.contentDocument?.querySelector(
		'[data-bge-component="initial-insertion"]',
	) as HTMLElement;
	expect(button.hidden).toBe(false);
	expect(button.querySelector('button')?.getAttribute('commandfor')).toBe(
		engine.commandBus.receiverId,
	);

	act(() => {
		engine.el.dispatchEvent(
			new CustomEvent('bge:saved', { detail: { main: '<p>filled</p>' } }),
		);
	});
	expect(button.hidden).toBe(true);

	act(() => {
		engine.el.dispatchEvent(new CustomEvent('bge:saved', { detail: { main: '' } }));
	});
	expect(button.hidden).toBe(false);

	// 処理中は空でも表示しない
	act(() => {
		engine.uiState.setProcessing(true);
	});
	expect(button.hidden).toBe(true);
});

test('ソース編集で空にしてビジュアルモードへ戻ると初期挿入ボタンが復活する（regression）', async () => {
	// replaceContents自体はコンテンツの内部状態を変えないモックなので、
	// 保存後の正規化結果をgetContentsAsStringの差し替えで模す
	let currentContent = '<p>content</p>';
	const engine = createMockEngine({
		getContentsAsString: () => currentContent,
		replaceContents: (value) => {
			currentContent = value.trim();
			return Promise.resolve();
		},
	});
	const { container } = renderView(engine, 'main', currentContent);

	act(() => {
		engine.uiState.setSourceMode('main', true);
	});
	const textarea = container.querySelector('textarea') as HTMLTextAreaElement;
	fireEvent.change(textarea, { target: { value: '' } });

	// ソースモードを抜ける（トグル経由でも、textareaのblur経由でも
	// isEmptyがコンテンツの実際の状態に揃うことを検証する）
	act(() => {
		engine.uiState.setSourceMode('main', false);
	});
	await act(async () => {
		await Promise.resolve();
	});

	const iframe = container.querySelector('iframe') as HTMLIFrameElement;
	const button = iframe.contentDocument?.querySelector(
		'[data-bge-component="initial-insertion"]',
	) as HTMLElement;
	expect(button.hidden).toBe(false);
});

test('初期挿入ボタンはダイアログが開いている間は隠れる', () => {
	const engine = createMockEngine();
	const { container } = renderView(engine, 'main', '');

	const iframe = container.querySelector('iframe') as HTMLIFrameElement;
	const button = iframe.contentDocument?.querySelector(
		'[data-bge-component="initial-insertion"]',
	) as HTMLElement;
	expect(button.hidden).toBe(false);

	act(() => {
		engine.uiState.openBlockCatalog();
	});
	expect(button.hidden).toBe(true);

	act(() => {
		engine.uiState.closeDialog();
	});
	expect(button.hidden).toBe(false);
});

test('アンマウントでResizeObserverが解除される', () => {
	const engine = createMockEngine();
	const { unmount } = renderView(engine);

	expect(ResizeObserverStub.instances.length).toBe(1);
	const observer = ResizeObserverStub.instances.at(0);
	expect(observer?.observe).toHaveBeenCalled();

	unmount();

	expect(observer?.disconnect).toHaveBeenCalled();
});

test('サイズ変化の通知でiframeの高さがコンテンツに追従する', async () => {
	const engine = createMockEngine();
	const { host, container } = renderView(engine);
	vi.spyOn(host.containerElement, 'getBoundingClientRect').mockReturnValue({
		height: 300,
	} as DOMRect);

	const observer = ResizeObserverStub.instances.at(0)!;
	await act(async () => {
		observer.callback([], observer);
		await new Promise((resolve) => requestAnimationFrame(resolve));
	});

	expect(container.querySelector('iframe')?.getAttribute('height')).toBe('320');
});

test('アンマウント前に積まれた高さ更新はアンマウントで取り消される', async () => {
	const engine = createMockEngine();
	const { host, unmount } = renderView(engine);
	const measure = vi.spyOn(host.containerElement, 'getBoundingClientRect');

	const observer = ResizeObserverStub.instances.at(0)!;
	observer.callback([], observer);
	unmount();
	await new Promise((resolve) => requestAnimationFrame(resolve));

	expect(measure).not.toHaveBeenCalled();
});
