import type { ItemSeed } from '@burger-editor/core';

import { createItem } from '@burger-editor/core';

import { fillMediaQueries, fillWrapper, WRAPPER_KEYS } from '../image/definition.js';

import { templateDefaults } from './defaults.js';
import { CAROUSEL_EDITABLE_PROPS, carouselPatternsOf } from './patterns.js';
import {
	assertSlidesNamed,
	defaultSlide,
	getSlides,
	IMAGE_KEYS,
	normalizeCarousel,
	SLIDE_KEYS,
	toAtLeastOne,
	toSlideImageValues,
	unnamedSlidesMessage,
} from './slides.js';
import style from './style.css';
import template from './template.html';

export type CarouselData = {
	// 全体の設定（`CarouselProps` と同じ名前と意味）。`pattern` は、保存のたびに
	// `normalizeItemData` が空を設定の先頭のパターン名で埋める。frozen-patty は数字や
	// `true` に見える属性値を数や真偽値として読むので、`pattern` と `accessibleName` は
	// 読み戻すと文字列以外のこともある（`normalizeCarousel` が文字列に戻す）
	pattern: string;
	autoplay: boolean;
	loop: 'none' | 'infinite' | 'rewind';
	slidesPerView: number;
	slidesPerMove: number;
	accessibleName: string;

	// スライドごとの値（すべて同じ長さの配列）。値の意味は image アイテムと同じ。
	// 画像の値（path から media まで）は、スライドの `<picture data-bge-list>` の
	// 入れ子のリストなので、スライドごとにさらに画像ごとの配列になる（image と同じ
	// 並びで、0 が `<img>`、1 以降が `<source>`）。`<img>`（0 番目）の media は、
	// 読み戻すと実行時は null になる。Why not `(string | null)[][]`: スライドを image の
	// 編集状態（`ImageData.media: string[]`）にそのまま渡すので型をそろえ、null は
	// image の `toEditorState`（`?? ''`）が吸収する
	path: string[][];
	alt: string[][];
	width: number[][];
	height: number[][];
	loading: ('eager' | 'lazy')[][];
	media: string[][];
	style: string[];
	scale: number[];
	scaleType: ('container' | 'original')[];
	aspectRatio: (`${number}/${number}` | 'revert')[];
	caption: string[];
	node: ('div' | 'button' | 'a')[];
	href: string[];
	target: ('_blank' | null)[];
	command: ('show-modal' | null)[];
	// スライドの名前（キャプションの文字、空なら alt）。`caption` / `alt` から導く値で、
	// 読み戻した値は使わない。CSS だけで表示したとき、標準の `::scroll-marker` の
	// 名前を `attr()` で付けるために持つ（Chromium は figcaption から figure の名前を
	// 計算せず、id で指す方法はブロックの複製で重複する）。
	// `toItemData` と、`toItemData` を通らないエージェント経由の保存（`validateItemData`）は
	// 名前の無いスライドを拒むので、これらの保存では空にならない。一方、すでに保存された
	// HTML や、`slideLabel` を書き直さない `item_update` では、空や古いまま残り得る
	slideLabel?: string[];
};

/**
 * carouselアイテムの定義（Editorを含まない）。`index.tsx` がEditorを合成する。
 */
export const carouselDefinition: ItemSeed<string, CarouselData> = {
	// 全体の設定（パターン・自動再生・ループ・移動枚数・アクセシブルネーム）は、ラッパーの
	// `data-bge-*` 属性として保存する。`style.css` は scroll snap による横並びと、
	// パターンが `native` のときの標準の矢印・ドット（`::scroll-button()` /
	// `::scroll-marker`）を持つ。表示枚数は属性値を CSS の計算に使えない（型付き `attr()` は Baseline では
	// ない。https://webstatus.dev/features/attr）ため、`data-bge-*` 属性ではなくラッパーの `style` の `--per-view` だけに
	// 保存する（2 か所に持つと、`toItemData` を通らないエージェント経由の保存で
	// 食い違う）。
	// 公開ページの動作はカルーセルのパターンが決め、`@burger-editor/runtime` が
	// 属性を読んでパターンに渡す。
	//
	// 既定値の正は `template.html` ひとつだけ。足すスライドの初期値や、未指定の
	// 全体設定は、`defaults.ts` がテンプレートを読んで導く（コードに値を写さない）
	version: __VERSION__,
	name: 'carousel',
	template,
	style,
	toEditorState(data, config) {
		const state = normalizeCarousel(data);
		// 保存 HTML にパターン名が無い（空の）ときは、保存したときと同じく設定の先頭で始める
		return state.pattern === ''
			? { ...state, pattern: carouselPatternsOf(config).defaultPattern }
			: state;
	},
	// 画面の保存・ブラウザ中継・エージェントの書き込みのどれでも、HTML にする直前に
	// かかる。冪等で、変えるものが無ければ同じオブジェクトを返し、throw しない
	normalizeItemData(data, config) {
		let next: Partial<CarouselData> = data;
		const set = (key: keyof CarouselData, value: unknown) => {
			if (next === data) {
				next = { ...data };
			}
			(next as Record<string, unknown>)[key] = value;
		};
		// パターン名を必ず記録する。空なら設定の先頭のパターン。登録済みのパターンなら、
		// その `useProps` に無い設定をテンプレートの値に戻す（パターンを切り替えた後に、
		// 使われない値を保存 HTML に残さない）。未登録のパターンでは戻さない（登録漏れや
		// 一時的な削除で、保存済みの値を失わない）
		// 書き込みは現在の値と合わせてから届く（`Item.import`）ので、`pattern` を持たない
		// 部分データは、パターンが分からないものとして触らない。戻すのも、データにあるキーだけ
		if ('pattern' in data) {
			const { patterns, defaultPattern, fallback } = carouselPatternsOf(config);
			const saved: unknown = data.pattern;
			const pattern =
				saved === undefined || saved === null || saved === ''
					? defaultPattern
					: String(saved);
			if (saved !== pattern) {
				set('pattern', pattern);
			}
			// 設定が使えないときは、組み込みの useProps で戻さない（設定の誤りで、
			// 作成者の値を黙って失わない）
			const selected = fallback
				? undefined
				: patterns.find((entry) => entry.name === pattern);
			if (selected) {
				const defaults = templateDefaults();
				for (const key of CAROUSEL_EDITABLE_PROPS) {
					if (
						key in data &&
						!selected.useProps.includes(key) &&
						data[key] !== defaults[key]
					) {
						set(key, defaults[key]);
					}
				}
			}
		}
		// 枚数を編集状態と同じ規則で数に整える。エージェントの書き込みは toItemData を
		// 通らないので、数でない値（文字列など）が `style` の `--per-view` に入るのを防ぐ
		const defaults = templateDefaults();
		for (const [key, integer] of [
			['slidesPerView', false],
			['slidesPerMove', true],
		] as const) {
			// useProps で戻した後の値（`next`）を整える。元の `data` を読むと、戻した値を
			// 上書きしてしまう
			if (key in next) {
				const count = toAtLeastOne(next[key], defaults[key], integer);
				if (count !== next[key]) {
					set(key, count);
				}
			}
		}
		// 画像の値をスライドごとの配列に揃える（平らな配列やスカラーのままだと、
		// frozen-patty が内側の <picture> を空にして <img> を失う）
		for (const key of IMAGE_KEYS) {
			const value = toSlideImageValues(key, data[key]);
			if (value !== data[key]) {
				set(key, value);
			}
		}
		// スライドは最低 1 枚。スライドごとの値がすべて空の配列だと、frozen-patty が
		// 外側のリストを空にし、次の保存で雛形にするスライドが失われる
		const slideCounts = SLIDE_KEYS.map((key) => {
			const value: unknown = next[key];
			return Array.isArray(value) ? value.length : undefined;
		}).filter((count) => count !== undefined);
		if (slideCounts.length > 0 && slideCounts.every((count) => count === 0)) {
			set('path', [['']]);
		}
		// スライドごとの配列の長さをそろえる。短いままだと、frozen-patty は足りない
		// スライドを 1 枚目の値（画像の配列を含む）で埋め、別のスライドの alt や
		// <source> が複製される。足りない分は追加直後のスライドの既定値で埋める
		const slideCount = Math.max(0, ...slideCounts);
		let fallback: ReturnType<typeof defaultSlide> | undefined;
		for (const key of SLIDE_KEYS) {
			const values: unknown = next[key];
			if (!Array.isArray(values) || values.length >= slideCount) {
				continue;
			}
			fallback ??= defaultSlide();
			const filler: unknown = fallback[key];
			set(
				key,
				Array.from({ length: slideCount }, (_, index) =>
					index < values.length
						? values[index]
						: Array.isArray(filler)
							? [...filler]
							: filler,
				),
			);
		}
		// スライドごとに image と同じ補正をかける（画像を選んだ2枚目以降の空の
		// media を既定値で埋める。空の media の <source> は、どの画面幅でも
		// <img> より先に採用される）
		const paths: unknown[] = Array.isArray(next.path) ? next.path : [];
		const medias: unknown[] = Array.isArray(next.media) ? next.media : [];
		let media: unknown[] | undefined;
		for (const [index, path] of paths.entries()) {
			const slide = {
				path: path as string[],
				media: medias[index] as string[] | undefined,
			};
			const filled = fillMediaQueries(slide, config);
			if (filled !== slide) {
				media ??= [...medias];
				media[index] = filled.media;
			}
		}
		if (media) {
			// 穴（SP 画像の無いスライド）は、画像の無い media にする
			set(
				'media',
				Array.from(media, (value) => (Array.isArray(value) ? value : [])),
			);
		}
		// スライドごとに、画像を包む要素（node / command / target）を image と同じ
		// 導き方（ポップアップとリンク先から）にそろえる。保存された node だけを信用すると、
		// 検査が見る要素と、実際に保存される要素が食い違う
		// （キーは image と共有する WRAPPER_KEYS。スライドごとの配列はここまでに
		// 同じ長さにそろっている）
		const columns: Record<(typeof WRAPPER_KEYS)[number], unknown[]> = {
			node: [],
			href: [],
			target: [],
			command: [],
		};
		for (const key of WRAPPER_KEYS) {
			const value: unknown = next[key];
			columns[key] = Array.isArray(value) ? value : [];
		}
		const wrapperTotal = Math.max(0, ...WRAPPER_KEYS.map((key) => columns[key].length));
		let rewritten: Record<'node' | 'command' | 'target', unknown[]> | undefined;
		for (let index = 0; index < wrapperTotal; index++) {
			const slide = Object.fromEntries(
				WRAPPER_KEYS.map((key) => [key, columns[key][index]]),
			) as Parameters<typeof fillWrapper>[0];
			const filled = fillWrapper(slide);
			if (filled !== slide) {
				rewritten ??= {
					node: [...columns.node],
					target: [...columns.target],
					command: [...columns.command],
				};
				rewritten.node[index] = filled.node;
				rewritten.target[index] = filled.target;
				rewritten.command[index] = filled.command;
			}
		}
		if (rewritten) {
			set('node', rewritten.node);
			set('target', rewritten.target);
			set('command', rewritten.command);
		}
		return next;
	},
	// toItemData を通らない書き込み（エージェント）が、HTML にする前に呼ぶ。
	// 編集画面の「決定」が拒むものと同じ理由を返す。形が不正な値（平らな path など）は
	// getSlides が整え、包む要素はスライドの検査が image と同じ導き方で決めるので、
	// normalizeItemData の後でも前でも結果は同じ（`normalizeCarousel` は名前の導出で
	// 文字列を前提にするので通さない）。`toItemData`（`assertSlidesNamed`）と同じ
	// `unnamedSlidesMessage` から理由を得るので、理由は 2 か所に書かない
	validateItemData(data) {
		const message = unnamedSlidesMessage(getSlides(data as CarouselData));
		return message ? [message] : [];
	},
	toItemData(state) {
		// 失敗はEditorDialogが表示し、ダイアログは開いたままになる。読み込み・
		// 並べ替え・削除は検査しないので、名前の無い保存済みスライドも扱える
		const data = normalizeCarousel(state);
		assertSlidesNamed(getSlides(data));
		return data;
	},
};

export default createItem<CarouselData>(carouselDefinition);
