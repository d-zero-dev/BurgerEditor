/**
 * baserCMS の管理画面が出す DOM を組み立てて、v3 の `BgE`（`@burger-editor/client`）を初期化する。
 *
 * 管理画面では PHP（`BurgerEditorHelper::editor()` と `templates/cell/BurgerEditor/display.php`）が
 * ブロックのテンプレート・タイプ編集フォーム・要素追加パネル・設定 JSON を HTML に埋め込み、
 * `BgE.init()` がそれを読む。ここでは、同じ DOM を `AdminFixtures`（baserCMS のリリースから写した
 * 素材）から作り、同じ順序で初期化する。
 *
 * `BgE` は 1 つのページで 1 回の初期化を前提にしたモジュール内の状態を持つ。Storybook は story を
 * 切り替えてもページを作り直さないので、`mountAdmin` は前回の DOM とダイアログを片付けてから
 * 初期化し直す。タイプのモジュール（`init.js`）の登録は、ページで 1 度だけ行う。
 * @module
 */

import * as BgE from '@bge/admin/BgE.js';

/** `config/setting.php` の `Bge`。client が読む値は `IBurgerEdintorConfig['setting']` */
export type BgeSetting = Record<string, unknown>;

/** baserCMS のリリースから写した素材（`scripts/import-fixtures.mjs` の出力） */
export interface AdminFixtures {
	/** `display.html`（ヘルパーの出力の差し込み位置が `<!--bge:*-->` の印になっている） */
	display: string;
	/** ブロック名 → `<div data-bgb="..." class="bgb-...">...</div>` */
	blocks: Readonly<Record<string, string>>;
	/** タイプ名 → 版とテンプレート（`#bge-config` の `types`） */
	types: Readonly<Record<string, { version: string; tmpl: string }>>;
	/** タイプ名 → タイプ編集フォーム */
	inputs: Readonly<Record<string, string>>;
	/** タイプ名 → `init.js` の中身 */
	inits: Readonly<Record<string, string>>;
	/** ブロック名 → 要素追加パネルの SVG */
	panels: Readonly<Record<string, string>>;
	/** 要素追加パネルのカテゴリ */
	category: ReadonlyArray<{
		name: string;
		blocks: ReadonlyArray<{ name: string; label: string }>;
	}>;
	/** ブロック設定ダイアログの選択肢（`blockClassOption`） */
	blockOptions: Readonly<Record<string, Readonly<Record<string, string>>>>;
	setting: BgeSetting;
}

export interface MountOptions {
	/** 本稿の初期コンテンツ（HTML）。既定は空 */
	content?: string;
	/** 下書きを使うか。文字列なら下書きの初期コンテンツ */
	draft?: boolean | string;
	/** 設定 JSON の `api`（一覧・アップロード・削除の URL） */
	api?: Record<string, string>;
	/** baserCMS のバージョン（`semver` として読める文字列。素材の版は `SOURCE.json` の `ref`） */
	cmsVersion: string;
	/**
	 * 管理画面ページの `<head>` に置く CSS の URL（読み込み順）。
	 * `ContentArea` が `link[href*="bge_style_default.css"]`・`bge_style.css`・`burger_editor.css` を
	 * 探して iframe に移すので、この 3 つのファイル名を含む URL を入れる
	 */
	stylesheets?: readonly string[];
	/**
	 * `stylesheets` の読み込みが終わるまで、初期化を待つか。
	 * 管理画面のページは CSS が読み込まれてからスクリプトが動く。jQuery UI のドラッグは、要素の
	 * `position` が `static` だと `relative` に書き換えるので、ダイアログを作る前に `.ui-dialog` の
	 * CSS が効いていなければならない。ブラウザでは待つ。読み込みを行わない jsdom では待たない
	 */
	waitForStylesheets?: boolean;
}

/** 置いた `<link>` を見分ける印 */
const LINK_MARK = 'data-bge-storybook';

/** 本稿・下書きを保持する hidden input の id（本物は編集中のフィールド名） */
const MAIN_FIELD_ID = 'BgeMainField';
const DRAFT_FIELD_ID = 'BgeDraftField';

/**
 * `init.js` を実行済みのタイプ。`BgE.registerTypeModule` は同じタイプをページで 1 度しか受け付けない。
 * `BgE` のレジストリは、この module が HMR で読み込み直されても残るので、`globalThis` に置く
 */
const globalState = globalThis as { __bgeStorybookTypes?: Set<string> };
const registeredTypes = (globalState.__bgeStorybookTypes ??= new Set<string>());

/** `<link>` の読み込みを待つ上限（ms）。`load` も `error` も来ない場合に、story が永久に待たないため */
const STYLESHEET_WAIT_LIMIT = 10_000;

/** 今のマウント */
let current: { root: HTMLElement; dispose(): void } | undefined;

/**
 *
 * @param value
 */
function escapeAttribute(value: string) {
	return value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
}

/**
 * `BurgerEditorHelper::defaultBlock()` の出力
 * @param fixtures
 */
function renderDefaultBlock(fixtures: AdminFixtures) {
	return Object.values(fixtures.blocks)
		.map((html) => `${html}\n`)
		.join('\n');
}

/**
 * `BurgerEditorHelper::inputArea()` の出力
 * @param fixtures
 */
function renderInputArea(fixtures: AdminFixtures) {
	return Object.entries(fixtures.inputs)
		.map(([name, html]) => `<div class="Type${name}">${html}</div>\n\n`)
		.join('');
}

/**
 * `BurgerEditorHelper::initArea()` の出力。`<script>` は実行されないので、`init.js` は別に実行する
 * @param fixtures
 */
function renderInitArea(fixtures: AdminFixtures) {
	return Object.keys(fixtures.inits)
		.map((name) => `<div class="Init${name}"></div>\n\n`)
		.join('');
}

/**
 * `BurgerEditorHelper::panelArea()` の出力
 * @param fixtures
 */
function renderPanelArea(fixtures: AdminFixtures) {
	const categories = fixtures.category
		.map(({ name, blocks }) => {
			const items = blocks
				.map(({ name: blockName, label }) => {
					// `convertAddon` が、カテゴリのブロックにテンプレートとアイコンがあることを保証する
					const svg = fixtures.panels[blockName];
					if (svg === undefined || fixtures.blocks[blockName] === undefined) {
						throw new Error(`block "${blockName}" has no template or panel icon`);
					}
					const figure = `<figure><div>${svg}</div><figcaption>${label}</figcaption></figure>\n`;
					return `<li data-bge-block="${escapeAttribute(blockName)}">${figure}</li>\n`;
				})
				.join('');
			return `<dt>${name}</dt><dd><ul>\n${items}</ul></dd>`;
		})
		.join('');
	return `<div class="bg-block-selection"><div class="bg-blocks"><dl>${categories}</dl></div></div>`;
}

/**
 * `display.html` の差し込み位置に、ヘルパーの出力を入れる
 * @param fixtures
 */
function renderDisplay(fixtures: AdminFixtures) {
	const slots: Record<string, string> = {
		defaultBlock: renderDefaultBlock(fixtures),
		inputArea: renderInputArea(fixtures),
		initArea: renderInitArea(fixtures),
		panelArea: renderPanelArea(fixtures),
	};
	return fixtures.display.replaceAll(/<!--bge:(\w+)-->/g, (_, slot: string) => {
		const html = slots[slot];
		if (html === undefined) {
			throw new Error(`display.html: unknown slot "${slot}"`);
		}
		return html;
	});
}

/**
 * `BurgerEditorHelper::editor()` の出力
 * @param fixtures
 * @param options
 */
function renderEditor(fixtures: AdminFixtures, options: MountOptions) {
	const useDraft = options.draft !== undefined && options.draft !== false;
	const config = {
		api: options.api ?? {},
		utility: {
			googleMapsApiKey: '',
			cssList: [],
			mainFieldId: MAIN_FIELD_ID,
			draftFieldId: useDraft ? DRAFT_FIELD_ID : null,
		},
		cmsVersion: options.cmsVersion,
		types: fixtures.types,
		blockClassOption: fixtures.blockOptions,
		setting: fixtures.setting,
	};

	const draft = useDraft
		? `<div class="draft-btn clearfix">
<div class="draft-tab-btn"><a id="CbeHonkouBtn" class="on">本稿モード</a><a id="CbeSoukouBtn">下書きモード</a></div>
<div class="draft-copy-btn"><a id="CbeHonkouCopyBtn">本稿を下書きにコピー</a><a id="CbeSoukouCopyBtn">下書きを本稿にコピー</a></div>
</div>
<input type="hidden" id="${DRAFT_FIELD_ID}" value="${escapeAttribute(typeof options.draft === 'string' ? options.draft : '')}">
<div id="DraftArea" class="bge-view-value bge_content bge-contents" hidden></div>`
		: '';

	const editor = `<h2 style="text-align:left;">コンテンツ編集エリア</h2>
<input type="hidden" id="${MAIN_FIELD_ID}" value="${escapeAttribute(options.content ?? '')}">
<div id="ValueMigrationMessage"></div>
${draft}
<script id="bge-config" type="application/json">${JSON.stringify(config).replaceAll('<', String.raw`\u003c`)}</script>
<div id="ValueArea" class="bge-view-value bge_content bge-contents"></div>
${renderDisplay(fixtures)}`;

	// 固定ページの編集画面（`bc-admin-third` の `layout/default.php` と `Pages/form.php`）の、編集領域を包む要素。
	// テーマの CSS は `.bca-main { font-size: 1.4rem }` のように祖先から文字・余白を決めるので、同じ構造にする。
	// ヘッダーとサイドバーは再現しない
	return `<div id="Page" class="bca-app">
<div id="Wrap" class="bca-container">
<main class="bca-main">
<article id="ContentsBody" class="contents-body bca-main__body">
<div class="bca-main__contents clearfix">
<div class="bca-section bca-section-editor-area">
${editor}
</div>
</div>
</article>
</main>
</div>
</div>`;
}

/**
 * タイプの `init.js` を実行して、タイプのモジュールを登録する（ページで 1 度だけ）。
 * @param inits
 */
function registerTypeModules(inits: AdminFixtures['inits']) {
	// `init.js` は `BgE` をグローバルから読む（`export let` の生きた束縛は名前空間のまま読める）
	(window as unknown as { BgE: unknown }).BgE = BgE;
	for (const [name, code] of Object.entries(inits)) {
		if (registeredTypes.has(name)) {
			continue;
		}
		try {
			// 管理画面では `<script>` として実行される。同じくグローバルのスコープで実行する

			new Function(code)();
		} catch (error) {
			throw new Error(`types/${name}/init.js の実行に失敗しました`, { cause: error });
		}
		// 成功したタイプだけを覚える。失敗の後のマウントでは、実行していないタイプだけをやり直し、
		// 成功済みのタイプを二重に登録しない（client は重複を警告して無視する）
		registeredTypes.add(name);
	}
}

/**
 * 前回のマウントが残した、`BgE` 外の状態を片付ける
 */
function clearPageState() {
	// 編集中の内容の退避先（キーの接頭辞は client の `ContentArea` が決める）。残っていると、
	// `ContentArea` が「前回編集したデータが残っています」と確認する
	for (const key of Object.keys(sessionStorage)) {
		if (key.startsWith('bge-')) {
			sessionStorage.removeItem(key);
		}
	}
}

/**
 * 管理画面を `root` の中に組み立てて、初期化する。
 * @param root 組み立て先（中身は置き換える）
 * @param fixtures
 * @param options
 * @returns 片付ける関数
 */
export async function mountAdmin(
	root: HTMLElement,
	fixtures: AdminFixtures,
	options: MountOptions,
) {
	unmountAdmin();
	clearPageState();

	const links = (options.stylesheets ?? []).map((href) => {
		const link = document.createElement('link');
		link.rel = 'stylesheet';
		link.href = href;
		link.setAttribute(LINK_MARK, '');
		document.head.append(link);
		return link;
	});

	let disposed = false;
	let onDisposed = () => {};
	const disposedSignal = new Promise<void>((resolve) => {
		onDisposed = resolve;
	});
	const dispose = () => {
		if (disposed) {
			return;
		}
		disposed = true;
		onDisposed();
		if (current === mounted) {
			current = undefined;
		}
		// jQuery UI のダイアログは、開いた要素を `body` 直下のラッパーへ移すので、`root` の外にある
		$('#ContentsEditArea, #PanelArea, #BgBlockConfigArea').each((_, element) => {
			if ($(element).hasClass('ui-dialog-content')) {
				$(element).dialog('destroy');
			}
		});
		$('.ui-dialog, .ui-widget-overlay, .ui-datepicker').remove();
		// `ContentArea` が iframe へ移した `<link>` は、すでに親から無い
		for (const link of links) {
			link.remove();
		}
		root.innerHTML = '';
		clearPageState();
	};
	const mounted = { root, dispose };
	current = mounted;

	if (options.waitForStylesheets) {
		await Promise.all(links.map((link) => waitForLoad(link, disposedSignal)));
		if (disposed) {
			// 待っている間に、別のマウントか片付けが入った（そのときに片付けは済んでいる）
			return dispose;
		}
	}

	root.innerHTML = renderEditor(fixtures, options);
	registerTypeModules(fixtures.inits);
	BgE.init();
	return dispose;
}

/**
 * `<link>` の読み込みが終わる（失敗でも、上限を過ぎても、マウントが片付けられても）まで待つ
 * @param link
 * @param disposed マウントが片付けられたら解決する
 */
function waitForLoad(link: HTMLLinkElement, disposed: Promise<void>) {
	return new Promise<void>((resolve) => {
		const timer = setTimeout(resolve, STYLESHEET_WAIT_LIMIT);
		const done = () => {
			clearTimeout(timer);
			resolve();
		};
		link.addEventListener('load', done, { once: true });
		// 読み込めなくても、初期化は進める（CSS が無い見た目になるだけ）
		link.addEventListener('error', done, { once: true });
		void disposed.then(done);
	});
}

/**
 * マウント済みの管理画面を片付ける（無ければ何もしない）
 */
export function unmountAdmin() {
	current?.dispose();
}
