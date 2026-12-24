import type { CarouselPatternSetup } from '@burger-editor/runtime';

/**
 * 表示中のスライドの番号と総数（`1–3 / 5` など）を、スライドのリストの下に表示するパターン。
 * `@burger-editor/runtime` の `docs/carousel-patterns.md` にあるサンプルと同じコード
 * @param context - ランタイムがパターンに渡す値
 * @param context.element - カルーセルのアイテム
 */
const position: CarouselPatternSetup = ({ element }) => {
	const list = element.querySelector('[data-bge-list]');
	const wrapper = list?.parentElement;
	if (!list || !wrapper) {
		return () => {};
	}
	const slides = [...list.children];
	const status = document.createElement('p');
	status.className = 'carousel-position';
	wrapper.append(status);

	const visible = new Set<Element>();
	const observer = new IntersectionObserver(
		(entries) => {
			for (const { target, intersectionRatio } of entries) {
				if (intersectionRatio >= 0.9) {
					visible.add(target);
				} else {
					visible.delete(target);
				}
			}
			const first = slides.findIndex((slide) => visible.has(slide)) + 1;
			const last = slides.findLastIndex((slide) => visible.has(slide)) + 1;
			if (first > 0) {
				status.textContent = `${first === last ? first : `${first}–${last}`} / ${slides.length}`;
			}
		},
		{ root: list, threshold: 0.9 },
	);
	for (const slide of slides) {
		observer.observe(slide);
	}

	return () => {
		observer.disconnect();
		status.remove();
	};
};

export default position;
