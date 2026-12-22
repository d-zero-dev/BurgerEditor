import { test, expect, beforeEach, afterEach, vi } from 'vitest';

import { animateInsertion } from './animate-insertion.js';

// Element.animate()に渡す引数と、完了・キャンセルの後にresolveすることだけを
// 検査するため、finishedを外から操作できる最小のAnimationスタブを差し込む。
// 本物のアニメーションで高さがどう変わるかは、補間に要るCSSを注入する
// editable-area-view.spec.tsxで検査する
class FakeAnimation {
	finished: Promise<void>;
	#reject!: (reason?: unknown) => void;
	#resolve!: () => void;

	constructor() {
		this.finished = new Promise<void>((resolve, reject) => {
			this.#resolve = resolve;
			this.#reject = reject;
		});
	}

	cancel() {
		this.#reject(new Error('canceled'));
	}

	finish() {
		this.#resolve();
	}
}

let lastAnimation: FakeAnimation | null = null;
let lastAnimateArgs: [Keyframe[], KeyframeAnimationOptions] | null = null;

beforeEach(() => {
	lastAnimation = null;
	lastAnimateArgs = null;
	vi.spyOn(Element.prototype, 'animate').mockImplementation((keyframes, options) => {
		lastAnimateArgs = [keyframes as Keyframe[], options as KeyframeAnimationOptions];
		lastAnimation = new FakeAnimation();
		return lastAnimation as unknown as Animation;
	});
});

afterEach(() => {
	vi.unstubAllGlobals(); // cspell:disable-line
	vi.restoreAllMocks();
});

test('通常時はprefers-reduced-motionを考慮した既定durationでアニメーションしfinished解決後にresolveする', async () => {
	vi.stubGlobal('matchMedia', () => ({ matches: false }));
	const marker = document.createElement('div');

	const promise = animateInsertion(marker);

	expect(lastAnimateArgs?.[1]).toEqual({ duration: 400, easing: 'ease' });
	expect(lastAnimateArgs?.[0]).toEqual([{ height: '0px' }, { height: 'auto' }]);
	expect(marker.style.overflow).toBe('hidden');

	lastAnimation?.finish();
	await expect(promise).resolves.toBeUndefined();
});

test('マーカーのgetBoundingClientRectを呼ばない', async () => {
	const marker = document.createElement('div');
	const measure = vi.spyOn(marker, 'getBoundingClientRect');

	const promise = animateInsertion(marker);
	lastAnimation?.finish();
	await promise;

	expect(measure).not.toHaveBeenCalled();
});

test('prefers-reduced-motion時はduration 0でアニメーションする（regression）', async () => {
	vi.stubGlobal('matchMedia', () => ({ matches: true }));
	const marker = document.createElement('div');

	const promise = animateInsertion(marker);

	expect(lastAnimateArgs?.[1].duration).toBe(0);

	lastAnimation?.finish();
	await expect(promise).resolves.toBeUndefined();
});

test('アニメーションがキャンセルされてもresolveする（finishedのreject経路も完了扱いにする）', async () => {
	vi.stubGlobal('matchMedia', () => ({ matches: false }));
	const marker = document.createElement('div');

	const promise = animateInsertion(marker);
	lastAnimation?.cancel();

	await expect(promise).resolves.toBeUndefined();
});

test('matchMediaが存在しない環境でも既定durationで動作する', async () => {
	// リテラルのundefinedはlintのuseless-undefined系オートフィックスで
	// 引数ごと消えるため、変数経由でmatchMedia自体を未定義化する
	const noMatchMedia: typeof window.matchMedia | undefined = undefined;
	vi.stubGlobal('matchMedia', noMatchMedia);
	const marker = document.createElement('div');

	const promise = animateInsertion(marker);

	expect(lastAnimateArgs?.[1].duration).toBe(400);

	lastAnimation?.finish();
	await expect(promise).resolves.toBeUndefined();
});
