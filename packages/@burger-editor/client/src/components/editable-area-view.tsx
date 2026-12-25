import type { EditableAreaHost, EditableAreaType } from '@burger-editor/core';

import { CSS_LAYER } from '@burger-editor/core';
import { appendStylesheetTo } from '@burger-editor/utils';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import { animateInsertion } from '../animate-insertion.js';
import { BLOCK_SWAP_VIEW_TRANSITION_CSS } from '../block-swap-view-transition-css.js';
import { useEngine } from '../engine-context.js';
import { useUIState } from '../use-engine.js';

import { BlockMenu } from './block-menu.js';
import { InitialInsertionButton } from './initial-insertion-button.js';

const CONTAINER_PADDING = 10;
const CONTENT_ID = 'bge-editable-area';

/**
 * The React shell of one editable area: the iframe hosting the edited
 * content, the HTML source textarea, and the in-frame UI islands
 * (block menu, initial insertion button) rendered through a portal.
 *
 * All presentation state is React state derived from `engine.uiState`
 * and engine events — the engine never touches this component's DOM.
 * The iframe is rendered unconditionally at a fixed position in the
 * tree (visibility is `hidden` only) because unmounting an iframe
 * destroys its document, and the engine owns the content inside it.
 * Reads the engine via {@link useEngine}, wired up by the view that
 * portals this component in (`createReactView`).
 * @param root0
 * @param root0.type
 * @param root0.initialContent
 * @param root0.stylesheets
 * @param root0.classList
 * @param root0.onReady
 * @example
 * ```tsx
 * <EditableAreaView
 * 	type="main"
 * 	initialContent={html}
 * 	stylesheets={stylesheets}
 * 	classList={classList}
 * 	onReady={(host) => resolve(host)}
 * />
 * ```
 */
export function EditableAreaView({
	type,
	initialContent,
	stylesheets,
	classList,
	onReady,
}: {
	readonly type: EditableAreaType;
	readonly initialContent: string;
	readonly stylesheets: readonly { readonly path: string; readonly id: string }[];
	readonly classList: readonly string[];
	readonly onReady: (host: EditableAreaHost) => void;
}) {
	const engine = useEngine();
	const sourceMode = useUIState((s) => s.sourceMode[type]);
	const processing = useUIState((s) => s.processing);
	const dialogOpen = useUIState((s) => s.openDialog !== null);
	const active = useUIState((s) => s.activeArea === type);

	const [sourceText, setSourceText] = useState(initialContent);
	const [isEmpty, setIsEmpty] = useState(initialContent.trim() === '');
	const [height, setHeight] = useState(0);
	const [containerElement, setContainerElement] = useState<HTMLElement | null>(null);
	const frameBody = containerElement?.ownerDocument.body ?? null;

	const initializedRef = useRef(false);

	// iframe文書はここで一度だけ組み立てる。再レンダリングでiframeが
	// unmountされると文書ごと消えるため、初期化はrefコールバック +
	// 一度きりガードで行い、以後iframeはツリーの固定位置に置き続ける
	const initFrame = (iframe: HTMLIFrameElement | null) => {
		if (!iframe || initializedRef.current) {
			return;
		}
		initializedRef.current = true;

		const frameWindow = iframe.contentWindow;
		if (!frameWindow) {
			throw new Error('Impossible error: The contentWindow of created iframe is null.');
		}
		const frameDoc = frameWindow.document;
		frameDoc.open();
		// ブラウザはopen/closeだけでhtml/head/bodyの骨組みを自動生成するが、
		// jsdomは生成しないため明示的に書き込む（実ブラウザでは等価）
		frameDoc.write('<!doctype html><html><head></head><body></body></html>');
		frameDoc.close();

		for (const { path, id } of stylesheets) {
			appendStylesheetTo(frameDoc, path, id);
		}

		// ポータルで差し込むブロックメニュー層と、agentによるブロック操作前の
		// 注視演出（BurgerBlock.highlight()、実体は highlightElement() が
		// トグルする [data-bge-highlight]）と、挿入マーカーの展開に要る補間の
		// 許可。client 本体の CSS は iframe 文書に読み込まれないため、ここで
		// 直接注入する。
		// BlockMenuView は CSS アンカーでブロック要素を参照する。包む要素が
		// position: absolute などの包含ブロックを作るとアンカーが解決できないため
		// static にし、重なり順は z-index のみ指定する。
		const injectedUiStyle = frameDoc.createElement('style');
		injectedUiStyle.textContent = `@layer ${CSS_LAYER.ui} {
			[data-bge-component='block-menu'] {
				position: static;
				z-index: 2147483647;
				pointer-events: none;
			}

			/* #0c7e9e はui.cssの--bge-ui-primary-colorと同じ値。iframe文書には
			   その:root変数定義が読み込まれない（このstyleタグがそもそも
			   その代替）ため、ここではvar()参照できずハードコードしている。
			   将来テーマカラーを変更する際はこの値も揃えて更新すること */
			@keyframes bge-highlight-blink {
				0%, 100% {
					outline-color: transparent;
					background-color: transparent;
				}
				50% {
					outline-color: #0c7e9e;
					background-color: rgb(12 126 158 / 12%);
				}
			}

			[data-bge-highlight] {
				outline: 3px solid transparent;
				outline-offset: 2px;
				animation: bge-highlight-blink 0.5s ease-in-out 2;
			}

			/* animateInsertion() が高さを 0 から auto へ補間するために要る。
			   継承するプロパティなので、文書のルートには付けない。付けると、
			   サイトの CSS にある auto への transition が編集画面でだけ動き、
			   公開ページと食い違う。挿入している間だけは、マーカーが包む
			   ブロックの中にも継承される */
			[data-bge-component='insert-point'] {
				interpolate-size: allow-keywords;
			}
		}

		${BLOCK_SWAP_VIEW_TRANSITION_CSS}`;
		frameDoc.head.append(injectedUiStyle);

		frameDoc.body.setAttribute('style', 'margin: 0; border: 0;');

		// このiframe文書内のボタンが commandfor で参照するバス受信要素
		engine.commandBus.createReceiver(frameDoc.body);

		const content = frameDoc.createElement('div');
		content.id = CONTENT_ID;
		content.style.setProperty('padding', `${CONTAINER_PADDING}px`, 'important');
		content.style.setProperty('overflow', 'hidden', 'important');
		content.style.setProperty('margin', '0', 'important');
		content.style.setProperty('box-sizing', 'border-box', 'important');
		content.classList.add(...classList);
		content.dataset.bgeComponent = 'editable-area';
		frameDoc.body.append(content);

		setContainerElement(content);
		onReady({ containerElement: content, animateInsertion });
	};

	// コンテンツの実サイズにiframeの高さを追従させる。監視の開始と解除を
	// 同じeffectに置き、待機中のrAFもアンマウントで取り消す
	useEffect(() => {
		if (!containerElement || typeof ResizeObserver === 'undefined') {
			return;
		}
		const stack = new DisposableStack();
		let raf = 0;
		stack.defer(() => cancelAnimationFrame(raf));

		const observer = new ResizeObserver(() => {
			cancelAnimationFrame(raf);
			raf = requestAnimationFrame(() => {
				setHeight(
					containerElement.getBoundingClientRect().height + CONTAINER_PADDING * 2,
				);
			});
		});
		observer.observe(containerElement);
		stack.defer(() => observer.disconnect());

		return () => stack.dispose();
	}, [containerElement]);

	useEffect(() => {
		const onSaved = (
			e: CustomEvent<{ readonly main: string; readonly draft?: string }>,
		) => {
			const value = type === 'main' ? e.detail.main : (e.detail.draft ?? '');
			setSourceText(value);
			setIsEmpty(value.trim() === '');
		};
		engine.el.addEventListener('bge:saved', onSaved);
		return () => {
			engine.el.removeEventListener('bge:saved', onSaved);
		};
	}, [engine, type]);

	// exit-transition effect（下）から最新のtextarea内容を読むためのフック。
	// exit effect自体は`sourceMode`の変化だけで再実行したい（キー入力のたび
	// ではない）ので、`sourceText`を直接deps配列に入れる代わりにこちらを使う
	const getPendingSourceText = useEffectEvent(() => sourceText);

	const commitSource = (value: string) => {
		void engine.commitSourceEdit(type, value).then(() => {
			const content = engine.getEditableContent(type);
			const committed = content?.getContentsAsString() ?? '';
			setSourceText(committed);
			setIsEmpty(committed.trim() === '');
		});
	};

	// ソースモードに入るときはコンテンツから最新のHTMLを同期的に引き直す。
	// 「propに相当する値（sourceMode）が変わったらstateを調整する」という
	// レンダー中の調整パターン（Preview.prevPathと同型）— effect内の
	// 同期setStateはカスケードレンダーを起こすため使わない
	const [prevSourceMode, setPrevSourceMode] = useState(sourceMode);
	if (sourceMode !== prevSourceMode) {
		setPrevSourceMode(sourceMode);
		if (sourceMode) {
			const content = engine.getEditableContent(type);
			const value = content?.getContentsAsString() ?? '';
			setSourceText(value);
			setIsEmpty(value.trim() === '');
		}
	}

	// 抜けるときはtextareaの内容をコンテンツへコミットする。非同期
	// （replaceContents→save）なのでeffect側で扱う。true→falseの遷移だけ
	// を検出する必要があるため、直前の値をrefで追跡する（マウント時や
	// false→falseの再レンダーでは何もしない）
	const wasSourceModeRef = useRef(sourceMode);
	useEffect(() => {
		const wasSourceMode = wasSourceModeRef.current;
		wasSourceModeRef.current = sourceMode;
		if (!wasSourceMode || sourceMode) {
			return;
		}
		let cancelled = false;
		void engine.commitSourceEdit(type, getPendingSourceText()).then(() => {
			if (cancelled) {
				return;
			}
			const content = engine.getEditableContent(type);
			const value = content?.getContentsAsString() ?? '';
			setSourceText(value);
			setIsEmpty(value.trim() === '');
		});
		return () => {
			cancelled = true;
		};
	}, [engine, type, sourceMode]);

	return (
		<div
			data-bge-component={`${type}-editable-area`}
			data-bge-component-mode={sourceMode ? 'source' : 'visual'}
			hidden={!active}>
			<textarea
				aria-label="HTMLソース"
				spellCheck={false}
				hidden={!sourceMode}
				disabled={!sourceMode}
				value={sourceText}
				onChange={(e) => setSourceText(e.currentTarget.value)}
				onBlur={(e) => commitSource(e.currentTarget.value)}
			/>
			{/* src無しでcontentDocumentを直接組み立てるためloadingは実質無関係
			    （lintの要求に合わせてlazyを明示） */}
			<iframe
				title={type === 'main' ? '本稿の編集エリア' : '下書きの編集エリア'}
				loading="lazy"
				style={{ inlineSize: '100%', overflow: 'hidden' }}
				height={height}
				hidden={sourceMode}
				ref={initFrame}
			/>
			{frameBody
				? createPortal(
						<>
							<div data-bge-component="block-menu">
								<BlockMenu container={frameBody} />
							</div>
							<div
								data-bge-component="initial-insertion"
								hidden={!(isEmpty && !processing && !dialogOpen)}>
								<InitialInsertionButton commandBusId={engine.commandBus.receiverId} />
							</div>
						</>,
						frameBody,
					)
				: null}
		</div>
	);
}
