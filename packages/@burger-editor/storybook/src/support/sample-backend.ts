import { createFakeBackend } from './fake-backend.js';

/**
 * Storybook の画像・ファイル選択に出す、最初の一覧を持つバックエンド。
 * 画像は 1 ページ（10 件）を超える数にして、ページ送りも確かめられるようにする。
 * 画像は 1 枚しか無いので、すべて同じ画像を指す（ID と名前だけが違う）。
 */
export function createSampleBackend() {
	return createFakeBackend({
		images: Array.from({ length: 23 }, (_, index) => ({
			name: `サンプル画像${index + 1}.png`,
			// 同じ画像を指すが、削除や選択は URL で照合されるので、1 つずつ違う URL にする
			url: `/files/bgeditor/bg-sample.png?n=${index + 1}`,
			size: 8332,
		})),
		files: Array.from({ length: 3 }, (_, index) => ({
			name: `サンプルファイル${index + 1}.pdf`,
			url: `/files/bgeditor/bg-sample.pdf?n=${index + 1}`,
			size: 152_402,
		})),
	});
}
