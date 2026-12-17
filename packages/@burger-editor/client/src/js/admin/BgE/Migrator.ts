import * as BgE from '../BgE.js';

import BurgerBlock from './BurgerBlock.js';
import BurgerType from './BurgerType.js';
import Util from './Util.js';

/**
 * 旧バージョンブロック/タイプのマイグレーション。
 * 2段階構成:
 * - autoMigration: data-bge 属性名変更など、表示に影響しない安全な自動修正（常時実行）
 * - migration: HTML 構造・クラス名の変更など破壊的更新（ユーザーがボタンで明示的に実行）
 * v1.x/CbEditor 時代のコンテンツから現行フォーマットへの変換ルールを集約。
 */
// eslint-disable-next-line unicorn/no-static-only-class
export default class Migrator {
	/**
	 * CbEditor 時代の画像パスに含まれる`cbeditor`・`cb-noimage.gif`・`cb-sample.png`を、
	 * それぞれ最初の一致だけ BurgerEditor の名前に置き換える。
	 * 移行元の入力要素が無いと`.val()`は`undefined`を返すため空文字として扱い、
	 * `.replace()`の例外で移行処理を止めない。複数選択の配列は先頭の値を使う。
	 * @param value 移行元の入力要素の`.val()`の戻り値
	 * @returns 置き換えたパス
	 */
	static convertCbePath(value?: string | number | string[]) {
		const path = Array.isArray(value) ? (value[0] ?? '') : `${value ?? ''}`;
		return path
			.replace('cbeditor', 'bgeditor') // cspell:disable-line
			.replace('cb-noimage.gif', 'bg-noimage.gif')
			.replace('cb-sample.png', 'bg-sample.png');
	}

	/**
	 * v2.10.0 より前の google-maps ブロックから、移行先の google-maps タイプのデータを取り出す。
	 * 緯度・経度が数値として読めないときは lat/lng/url を含めず、タイプのテンプレートの既定値を残す。
	 * NaN を保存しないため。
	 * @param el 移行元のブロック要素
	 * @returns google-maps タイプに渡すデータ
	 */
	static extractLegacyGoogleMapsData(el: HTMLElement): BgE.IBurgerTypeContentData {
		const lat = Number.parseFloat(
			readLegacyValue(el.querySelector('.bge-lat, .cbe-lat')) as string,
		);
		const lng = Number.parseFloat(
			readLegacyValue(el.querySelector('.bge-lng, .cbe-lng')) as string,
		);
		const zoom = readLegacyValue(el.querySelector('.bge-zoom, .cbe-zoom'));
		if (Number.isNaN(lat) || Number.isNaN(lng)) {
			return { zoom };
		}
		return {
			lat,
			lng,
			zoom,
			url: `//maps.apple.com/?q=${lat},${lng}`,
		};
	}

	/**
	 * 強制的なマイグレーション
	 *
	 * 強制的に書き換えてしまっても問題ないもの
	 * - data-bge属性のプロパティ名の互換対応
	 * @param containerElement
	 */
	static autoMigration(containerElement: HTMLElement) {
		for (const link of containerElement.querySelectorAll<HTMLElement>(
			'[data-bgt="download-file"] [data-bge="url:href"]',
		)) {
			link.dataset.bge = 'path:href';
		}
		const selectors = [
			'[data-bgt="image"]',
			'[data-bgt="image-link"]',
			'[data-bgt="trimmed-image"]',
			'[data-bgt="trimmed-image-link"]',
		];
		for (const element of containerElement.querySelectorAll<HTMLElement>(
			selectors.join(','),
		)) {
			const hidden = element.querySelectorAll('[data-bge="popup"]');
			if (hidden.length === 0) {
				continue;
			}
			const data = BurgerType.contentExport(element);
			const path = data.path as string;
			const popup = [true, 1, '1', 'true'].includes(
				data.popup as boolean | number | string,
			);
			for (const child of element.querySelectorAll<HTMLElement>(':scope > div')) {
				child.dataset.bgePopup = popup ? '1' : '0';
				child.dataset.bgeEmpty = /bg-noimage\.gif$/.test(path) ? '1' : '0';
				child.dataset.bge = 'popup:data-bge-popup, empty:data-bge-empty';
			}
			for (const input of hidden) {
				input.remove();
			}
			element.dataset.bgtVer = 'v2.5.0';
		}
		for (const link of containerElement.querySelectorAll('[data-bgt="button"] a[role]')) {
			link.removeAttribute('role');
		}
		for (const table of containerElement.querySelectorAll(
			'[data-bgt="table"] table[summary]',
		)) {
			table.removeAttribute('summary');
		}
	}

	/**
	 * 古いブロックをチェックしてマイグレーションボタンを表示
	 *
	 * また、強制的に変更する部分はそれを実行する
	 * @param contentArea 表示領域（本稿 or 下書き）
	 * @param containerElement
	 */
	static check(containerElement: HTMLElement) {
		// 強制マイグレーション処理
		Migrator.autoMigration(containerElement);

		// タイプごとのバージョンチェック
		let oldVersionCount = 0;
		for (const el of containerElement.querySelectorAll<HTMLElement>('[data-bgt]')) {
			const type = BurgerType.getInstance(el);
			if (!type) {
				continue;
			}
			if (type.isOld) {
				// eslint-disable-next-line no-console
				console.log(`Old Block: ${type.name}`);
				oldVersionCount++;
			}
		}
		const hasOldVersion = !!oldVersionCount;

		// 2.0.0以前のブロック・BurgerEditorで作成されていないコンテンツ
		const unknownBlockCount = containerElement.querySelectorAll(
			':scope > :not([data-bgb]), :scope > [data-bgb="unknown"]',
		).length;
		const hasOldBlocks = !!unknownBlockCount;

		// eslint-disable-next-line no-console
		console.info(`Old Blocks: ${oldVersionCount}, Unknown Blocks: ${unknownBlockCount}`);

		const message = document.getElementById('ValueMigrationMessage');
		if (!message) {
			return;
		}
		const available = hasOldBlocks || hasOldVersion;
		message.hidden = !available;
		message.replaceChildren();
		if (available) {
			message.innerHTML =
				'<p>BurgerEditorで作成されていないコンテンツが含まれているか、<br>古いバージョンのブロックが使われています</p><p>ブロックをアップデートしますか？</p>';
			const button = document.createElement('button');
			button.type = 'button';
			button.textContent = 'アップデートする';
			message.append(button);
			button.addEventListener('click', async () => {
				button.innerHTML = 'アップデート中...<span></span>';
				button.disabled = true;
				await Migrator.migration(containerElement);
				BgE.save();
			});
		}
	}

	/**
	 * 通常の任意で行うマイグレーション
	 *
	 * HTMLの構造やクラス名など、構造・スタイルに関わるもの
	 * アップデートボタンにより呼び出される
	 * @param contentArea 対象のコンテンツ領域
	 * @param containerElement
	 */
	static async migration(containerElement: HTMLElement) {
		// タイプごとのアップデート処理
		for (const typeEl of containerElement.querySelectorAll<HTMLElement>('[data-bgt]')) {
			const type = BurgerType.getInstance(typeEl);
			if (!type) {
				throw new Error(
					'data-bgt属性を持っていますが、BurgerTypeインスタンスに紐付けられていません。',
				);
			}
			await type.upgrade();
		}

		/**
		 * unknownブロックのための処理
		 */
		// tslint:disable-next-line:only-arrow-functions
		for (const source of containerElement.querySelectorAll<HTMLElement>(
			'[data-bgb="unknown"]',
		)) {
			// tslint:disable-next-line:no-invalid-this

			const legacy = [
				...source.querySelectorAll<HTMLElement>(
					'.bgb-container, .bg-editor-block-container, .cb-editor-block-container',
				),
			];

			// download-file
			if (legacy.some((element) => element.classList.contains('DownloadFile'))) {
				const block = new BurgerBlock('download-file');
				let data: BgE.IBurgerTypeContentData;
				const version =
					source.querySelector<HTMLElement>('[data-type-version]')?.dataset.typeVersion ||
					'';
				if (
					source.querySelector('[data-bge]') !== null &&
					BgE.versionCheck.gte(version, '2.0.0')
				) {
					data = BurgerType.contentExport(source);
				} else {
					const val =
						readLegacyValue(source.querySelector('.bge-download-file-url')) || '';
					data = {
						name: source.querySelector('.bge-download-file-name, .cbe-download-file-name')
							?.innerHTML,
						path: Array.isArray(val) ? val[0] : val,
						size: 0,
						'formated-size': '0kB',
					};
				}
				void block.types[0]?.import(data);
				block.importOptions(BurgerBlock.extractOptions(legacy[0]!));
				block.importCustomClassList(BurgerBlock.extractCustomClass(legacy[0]!));
				block.importGridInfo(BurgerBlock.extractGridRatio(legacy[0]!));
				source.after(block.node);
				source.remove();
			}
			// google-maps
			if (
				legacy.some((element) => element.classList.contains('GoogleMaps')) ||
				legacy.some((element) => element.classList.contains('GoogleMap'))
			) {
				const block = new BurgerBlock('google-maps');
				let data: BgE.IBurgerTypeContentData;
				const version =
					source.querySelector<HTMLElement>('[data-type-version]')?.dataset.typeVersion ||
					'';
				if (
					source.querySelector('[data-bge]') !== null &&
					BgE.versionCheck.gte(version, '2.10.0')
				) {
					data = BurgerType.contentExport(source);
				} else {
					data = Migrator.extractLegacyGoogleMapsData(source);
				}
				void block.types[0]?.import(data);
				block.importOptions(BurgerBlock.extractOptions(legacy[0]!));
				block.importCustomClassList(BurgerBlock.extractCustomClass(legacy[0]!));
				block.importGridInfo(BurgerBlock.extractGridRatio(legacy[0]!));
				source.after(block.node);
				source.remove();
			}
			// image-link
			const convertImageLink = (_: number, el: HTMLElement) => {
				const imgLink = el;
				let data: BgE.IBurgerTypeContentData;
				const version =
					imgLink.querySelector<HTMLElement>('[data-type-version]')?.dataset
						.typeVersion || '';
				if (
					imgLink.querySelector('[data-bge]') !== null &&
					BgE.versionCheck.gte(version, '2.0.0')
				) {
					data = BurgerType.contentExport(imgLink);
				} else if (
					legacy.some((element) => element.classList.contains('cb-editor-type'))
				) {
					data = {
						path: Migrator.convertCbePath(
							readLegacyValue(imgLink.querySelector('.cbe-image-link-url')),
						),
						link: readLegacyValue(imgLink.querySelector('.cbe-image-link-link')),
						target:
							readLegacyValue(imgLink.querySelector('.cbe-image-link-target')) === '1'
								? '_blank'
								: '',
						caption: imgLink.querySelector('.cbe-image-link-caption')?.innerHTML,
						alt: Array.from(
							imgLink.querySelectorAll('.cbe-image-link-caption'),
							(element) => element.textContent ?? '',
						).join(''),
					};
				} else {
					data = {
						path: readLegacyValue(imgLink.querySelector('.bge-image-link-url')),
						link: readLegacyValue(imgLink.querySelector('.bge-image-link-link')),
						target:
							readLegacyValue(imgLink.querySelector('.bge-image-link-target')) === '1'
								? '_blank'
								: '',
						caption: imgLink.querySelector('.bge-image-link-caption')?.innerHTML,
						alt: Array.from(
							imgLink.querySelectorAll('.bge-image-link-caption'),
							(element) => element.textContent ?? '',
						).join(''),
					};
				}
				return data;
			};
			// image-link1
			if (legacy.some((element) => element.classList.contains('ImageLink1'))) {
				const block = new BurgerBlock('image-link1');
				block.importTypes((i) =>
					convertImageLink(
						i,
						source.querySelectorAll<HTMLElement>(
							'.bg-editor-type, .cb-editor-type, [data-bge-type]',
						)[i]!,
					),
				);
				block.importOptions(BurgerBlock.extractOptions(legacy[0]!));
				block.importCustomClassList(BurgerBlock.extractCustomClass(legacy[0]!));
				block.importGridInfo(BurgerBlock.extractGridRatio(legacy[0]!));
				source.after(block.node);
				source.remove();
			}
			// image-link2
			if (legacy.some((element) => element.classList.contains('ImageLink2'))) {
				const block = new BurgerBlock('image-link2');
				block.importTypes((i) =>
					convertImageLink(
						i,
						source.querySelectorAll<HTMLElement>(
							'.bg-editor-type, .cb-editor-type, [data-bge-type]',
						)[i]!,
					),
				);
				block.importOptions(BurgerBlock.extractOptions(legacy[0]!));
				block.importCustomClassList(BurgerBlock.extractCustomClass(legacy[0]!));
				block.importGridInfo(BurgerBlock.extractGridRatio(legacy[0]!));
				source.after(block.node);
				source.remove();
			}
			// image-link3
			if (legacy.some((element) => element.classList.contains('ImageLink3'))) {
				const block = new BurgerBlock('image-link3');
				block.importTypes((i) =>
					convertImageLink(
						i,
						source.querySelectorAll<HTMLElement>(
							'.bg-editor-type, .cb-editor-type, [data-bge-type]',
						)[i]!,
					),
				);
				block.importOptions(BurgerBlock.extractOptions(legacy[0]!));
				block.importCustomClassList(BurgerBlock.extractCustomClass(legacy[0]!));
				block.importGridInfo(BurgerBlock.extractGridRatio(legacy[0]!));
				source.after(block.node);
				source.remove();
			}
			// image-link
			const convertTrimmedImageLink = (_: number, el: HTMLElement) => {
				const imgLink = el;
				let data: BgE.IBurgerTypeContentData;
				if (imgLink.querySelector('[data-bge]') === null) {
					data = {
						path: readLegacyValue(imgLink.querySelector('.bge-image-link-trimmed-url')),
						link: readLegacyValue(imgLink.querySelector('.bge-image-link-trimmed-link')),
						target:
							readLegacyValue(imgLink.querySelector('.bge-image-link-trimmed-target')) ===
							'1'
								? '_blank'
								: '',
						caption: imgLink.querySelector('.bge-image-link-trimmed-caption')?.innerHTML,
						alt: Array.from(
							imgLink.querySelectorAll('.bge-image-link-trimmed-caption'),
							(element) => element.textContent ?? '',
						).join(''),
					};
				} else {
					data = BurgerType.contentExport(imgLink);
				}
				return data;
			};
			// trimmed-image-link3
			if (legacy.some((element) => element.classList.contains('SquareImageLink2'))) {
				for (const element of legacy) element.classList.remove('SquareImageLink2');
				const block = new BurgerBlock('trimmed-image-link2');
				block.importTypes((i) =>
					convertTrimmedImageLink(
						i,
						source.querySelectorAll<HTMLElement>(
							'.bg-editor-type, .cb-editor-type, [data-bge-type]',
						)[i]!,
					),
				);
				block.importOptions(BurgerBlock.extractOptions(legacy[0]!));
				block.importCustomClassList(BurgerBlock.extractCustomClass(legacy[0]!));
				block.importGridInfo(BurgerBlock.extractGridRatio(legacy[0]!));
				source.after(block.node);
				source.remove();
			}
			// trimmed-image-link3
			if (legacy.some((element) => element.classList.contains('SquareImageLink3'))) {
				for (const element of legacy) element.classList.remove('SquareImageLink3');
				const block = new BurgerBlock('trimmed-image-link3');
				block.importTypes((i) =>
					convertTrimmedImageLink(
						i,
						source.querySelectorAll<HTMLElement>(
							'.bg-editor-type, .cb-editor-type, [data-bge-type]',
						)[i]!,
					),
				);
				block.importOptions(BurgerBlock.extractOptions(legacy[0]!));
				block.importCustomClassList(BurgerBlock.extractCustomClass(legacy[0]!));
				block.importGridInfo(BurgerBlock.extractGridRatio(legacy[0]!));
				source.after(block.node);
				source.remove();
			}
			// image
			const convertImage = (_: number, el: HTMLElement) => {
				const img = el;
				let data: BgE.IBurgerTypeContentData;
				if (img.querySelector('[data-bge]') !== null) {
					data = BurgerType.contentExport(img);
				} else if (
					legacy.some((element) => element.classList.contains('cb-editor-type'))
				) {
					data = {
						path: Migrator.convertCbePath(
							readLegacyValue(img.querySelector('.cbe-image-url')),
						),
						popup: readLegacyValue(img.querySelector('.cbe-image-popup')) === '1',
						caption: img.querySelector('.cbe-image-caption')?.innerHTML,
						alt: Array.from(
							img.querySelectorAll('.cbe-image-caption'),
							(element) => element.textContent ?? '',
						).join(''),
					};
				} else {
					data = {
						path: readLegacyValue(img.querySelector('.bge-image-url')),
						popup: readLegacyValue(img.querySelector('.bge-image-popup')) === '1',
						caption: img.querySelector('.bge-image-caption')?.innerHTML,
						alt: Array.from(
							img.querySelectorAll('.bge-image-caption'),
							(element) => element.textContent ?? '',
						).join(''),
					};
				}
				return data;
			};
			// image1
			if (legacy.some((element) => element.classList.contains('Image1'))) {
				const block = new BurgerBlock('image1');
				block.importTypes((i) =>
					convertImage(
						i,
						source.querySelectorAll<HTMLElement>(
							'.bg-editor-type, .cb-editor-type, [data-bge-type]',
						)[i]!,
					),
				);
				block.importOptions(BurgerBlock.extractOptions(legacy[0]!));
				block.importCustomClassList(BurgerBlock.extractCustomClass(legacy[0]!));
				block.importGridInfo(BurgerBlock.extractGridRatio(legacy[0]!));
				source.after(block.node);
				source.remove();
			}
			// image2
			if (legacy.some((element) => element.classList.contains('Image2'))) {
				const block = new BurgerBlock('image2');
				block.importTypes((i) =>
					convertImage(
						i,
						source.querySelectorAll<HTMLElement>(
							'.bg-editor-type, .cb-editor-type, [data-bge-type]',
						)[i]!,
					),
				);
				block.importOptions(BurgerBlock.extractOptions(legacy[0]!));
				block.importCustomClassList(BurgerBlock.extractCustomClass(legacy[0]!));
				block.importGridInfo(BurgerBlock.extractGridRatio(legacy[0]!));
				source.after(block.node);
				source.remove();
			}
			// image3
			if (legacy.some((element) => element.classList.contains('Image3'))) {
				const block = new BurgerBlock('image3');
				block.importTypes((i) =>
					convertImage(
						i,
						source.querySelectorAll<HTMLElement>(
							'.bg-editor-type, .cb-editor-type, [data-bge-type]',
						)[i]!,
					),
				);
				block.importOptions(BurgerBlock.extractOptions(legacy[0]!));
				block.importCustomClassList(BurgerBlock.extractCustomClass(legacy[0]!));
				block.importGridInfo(BurgerBlock.extractGridRatio(legacy[0]!));
				source.after(block.node);
				source.remove();
			}
			// image4
			if (legacy.some((element) => element.classList.contains('Image4'))) {
				const block = new BurgerBlock('image4');
				block.importTypes((i) =>
					convertImage(
						i,
						source.querySelectorAll<HTMLElement>(
							'.bg-editor-type, .cb-editor-type, [data-bge-type]',
						)[i]!,
					),
				);
				block.importOptions(BurgerBlock.extractOptions(legacy[0]!));
				block.importCustomClassList(BurgerBlock.extractCustomClass(legacy[0]!));
				block.importGridInfo(BurgerBlock.extractGridRatio(legacy[0]!));
				source.after(block.node);
				source.remove();
			}
			// image5
			if (legacy.some((element) => element.classList.contains('Image5'))) {
				const block = new BurgerBlock('image5');
				block.importTypes((i) =>
					convertImage(
						i,
						source.querySelectorAll<HTMLElement>(
							'.bg-editor-type, .cb-editor-type, [data-bge-type]',
						)[i]!,
					),
				);
				block.importOptions(BurgerBlock.extractOptions(legacy[0]!));
				block.importCustomClassList(BurgerBlock.extractCustomClass(legacy[0]!));
				block.importGridInfo(BurgerBlock.extractGridRatio(legacy[0]!));
				source.after(block.node);
				source.remove();
			}
			// image-link
			const convertTrimmedImage = (_: number, el: HTMLElement) => {
				const imgLink = el;
				let data: BgE.IBurgerTypeContentData;
				if (imgLink.querySelector('[data-bge]') === null) {
					data = {
						path: readLegacyValue(imgLink.querySelector('.bge-image-trimmed-url')),
						link: readLegacyValue(imgLink.querySelector('.bge-image-trimmed-link-link')),
						target:
							readLegacyValue(imgLink.querySelector('.bge-image-trimmed-link-target')) ===
							'1'
								? '_blank'
								: '',
						caption: imgLink.querySelector('.bge-image-trimmed-caption')?.innerHTML,
						alt: Array.from(
							imgLink.querySelectorAll('.bge-image-trimmed-caption'),
							(element) => element.textContent ?? '',
						).join(''),
					};
				} else {
					data = BurgerType.contentExport(imgLink);
				}
				return data;
			};
			// trimmed-image2
			if (legacy.some((element) => element.classList.contains('SquareImage2'))) {
				for (const element of legacy) element.classList.remove('SquareImage2');
				const block = new BurgerBlock('trimmed-image2');
				block.importTypes((i) =>
					convertTrimmedImage(
						i,
						source.querySelectorAll<HTMLElement>(
							'.bg-editor-type, .cb-editor-type, [data-bge-type]',
						)[i]!,
					),
				);
				block.importOptions(BurgerBlock.extractOptions(legacy[0]!));
				block.importCustomClassList(BurgerBlock.extractCustomClass(legacy[0]!));
				block.importGridInfo(BurgerBlock.extractGridRatio(legacy[0]!));
				source.after(block.node);
				source.remove();
			}
			// trimmed-image3
			if (legacy.some((element) => element.classList.contains('SquareImage3'))) {
				for (const element of legacy) element.classList.remove('SquareImage3');
				const block = new BurgerBlock('trimmed-image3');
				block.importTypes((i) =>
					convertTrimmedImage(
						i,
						source.querySelectorAll<HTMLElement>(
							'.bg-editor-type, .cb-editor-type, [data-bge-type]',
						)[i]!,
					),
				);
				block.importOptions(BurgerBlock.extractOptions(legacy[0]!));
				block.importCustomClassList(BurgerBlock.extractCustomClass(legacy[0]!));
				block.importGridInfo(BurgerBlock.extractGridRatio(legacy[0]!));
				source.after(block.node);
				source.remove();
			}
			// table
			if (legacy.some((element) => element.classList.contains('Table'))) {
				const block = new BurgerBlock('table');
				let data: BgE.IBurgerTypeContentData;
				if (legacy.some((element) => element.querySelector('[data-bge]') !== null)) {
					data = BurgerType.contentExport(source);
				} else {
					data = {};
					const table = readLegacyValue(
						source.querySelector('.bge-table-full, .cbe-table-full'),
					) as string;
					const template = document.createElement('template');
					template.innerHTML = table || '';
					for (const [i, row] of [...template.content.querySelectorAll('tr')].entries()) {
						data[`th-${i}`] = row.querySelector('th')?.innerHTML;
						data[`td-${i}`] = row.querySelector('td')?.innerHTML;
					}
				}
				void block.types[0]?.import(data);
				block.importOptions(BurgerBlock.extractOptions(legacy[0]!));
				block.importCustomClassList(BurgerBlock.extractCustomClass(legacy[0]!));
				block.importGridInfo(BurgerBlock.extractGridRatio(legacy[0]!));
				source.after(block.node);
				source.remove();
			}
			// text-float-image
			const convertTextFloatImage = (el: HTMLElement) => {
				const txtImg = el;
				let data: BgE.IBurgerTypeContentData;
				const version =
					txtImg.querySelector<HTMLElement>('[data-type-version]')?.dataset.typeVersion ||
					'';
				if (
					txtImg.querySelector('[data-bge]') !== null &&
					BgE.versionCheck.gte(version, '2.0.0')
				) {
					data = BurgerType.contentExport(txtImg);
				} else if (
					legacy.some((element) =>
						element.classList.contains('cb-editor-block-container'),
					)
				) {
					data = {
						path: Migrator.convertCbePath(
							readLegacyValue(txtImg.querySelector('.cbe-image-url')),
						),
						popup: readLegacyValue(txtImg.querySelector('.cbe-image-popup')) === '1',
						caption: txtImg.querySelector('.cbe-image-caption')?.innerHTML,
						alt: Array.from(
							txtImg.querySelectorAll('.cbe-image-caption'),
							(element) => element.textContent ?? '',
						).join(''),
						ckeditor: txtImg.querySelector('.TypeCKEditor .cbe-ckeditor')?.innerHTML,
					};
				} else {
					data = {
						path: readLegacyValue(txtImg.querySelector('.bge-image-url')),
						popup: readLegacyValue(txtImg.querySelector('.bge-image-popup')) === '1',
						caption: txtImg.querySelector('.bge-image-caption')?.innerHTML,
						alt: Array.from(
							txtImg.querySelectorAll('.bge-image-caption'),
							(element) => element.textContent ?? '',
						).join(''),
						ckeditor: txtImg.querySelector('.TypeCKEditor .bge-ckeditor')?.innerHTML,
					};
				}
				return data;
			};
			// text-float-image1
			if (legacy.some((element) => element.classList.contains('TextFloatImage1'))) {
				const block = new BurgerBlock('text-float-image1');
				const { path, popup, caption, alt, ckeditor } = convertTextFloatImage(source);
				void block.types[0]?.import({ path, popup, caption, alt });
				void block.types[1]?.import({ ckeditor });
				block.importOptions(BurgerBlock.extractOptions(legacy[0]!));
				block.importCustomClassList(BurgerBlock.extractCustomClass(legacy[0]!));
				block.importGridInfo(BurgerBlock.extractGridRatio(legacy[0]!));
				source.after(block.node);
				source.remove();
			}
			// text-float-image2
			if (legacy.some((element) => element.classList.contains('TextFloatImage2'))) {
				const block = new BurgerBlock('text-float-image2');
				const { path, popup, caption, alt, ckeditor } = convertTextFloatImage(source);
				void block.types[0]?.import({ path, popup, caption, alt });
				void block.types[1]?.import({ ckeditor });
				block.importOptions(BurgerBlock.extractOptions(legacy[0]!));
				block.importCustomClassList(BurgerBlock.extractCustomClass(legacy[0]!));
				block.importGridInfo(BurgerBlock.extractGridRatio(legacy[0]!));
				source.after(block.node);
				source.remove();
			}
			// text-image
			const convertTextImage = (el: HTMLElement) => {
				const txtImg = el;
				let data: BgE.IBurgerTypeContentData;
				const version =
					txtImg.querySelector<HTMLElement>('[data-type-version]')?.dataset.typeVersion ||
					'';
				if (
					txtImg.querySelector('[data-bge]') !== null &&
					BgE.versionCheck.gte(version, '2.0.0')
				) {
					data = BurgerType.contentExport(txtImg);
				} else if (
					legacy.some((element) =>
						element.classList.contains('cb-editor-block-container'),
					)
				) {
					data = {
						path: Migrator.convertCbePath(
							readLegacyValue(txtImg.querySelector('.cbe-image-url')),
						),
						popup: readLegacyValue(txtImg.querySelector('.cbe-image-popup')) === '1',
						caption: txtImg.querySelector('.cbe-image-caption')?.innerHTML,
						alt: Array.from(
							txtImg.querySelectorAll('.cbe-image-caption'),
							(element) => element.textContent ?? '',
						).join(''),
						ckeditor: txtImg.querySelector('.TypeCKEditor .cbe-ckeditor')?.innerHTML,
					};
				} else {
					data = {
						path: readLegacyValue(txtImg.querySelector('.bge-image-url')),
						popup: readLegacyValue(txtImg.querySelector('.bge-image-popup')) === '1',
						caption: txtImg.querySelector('.bge-image-caption')?.innerHTML,
						alt: Array.from(
							txtImg.querySelectorAll('.bge-image-caption'),
							(element) => element.textContent ?? '',
						).join(''),
						ckeditor: txtImg.querySelector('.TypeCKEditor .bge-ckeditor')?.innerHTML,
					};
				}
				return data;
			};
			// text-image1
			if (legacy.some((element) => element.classList.contains('TextImage1'))) {
				const block = new BurgerBlock('text-image1');
				const { path, popup, caption, alt, ckeditor } = convertTextImage(source);
				void block.types[0]?.import({ ckeditor });
				void block.types[1]?.import({ path, popup, caption, alt });
				block.importOptions(BurgerBlock.extractOptions(legacy[0]!));
				block.importCustomClassList(BurgerBlock.extractCustomClass(legacy[0]!));
				block.importGridInfo(BurgerBlock.extractGridRatio(legacy[0]!));
				source.after(block.node);
				source.remove();
			}
			// text-image2
			if (legacy.some((element) => element.classList.contains('TextImage2'))) {
				const block = new BurgerBlock('text-image2');
				const { path, popup, caption, alt, ckeditor } = convertTextImage(source);
				void block.types[0]?.import({ path, popup, caption, alt });
				void block.types[1]?.import({ ckeditor });
				block.importOptions(BurgerBlock.extractOptions(legacy[0]!));
				block.importCustomClassList(BurgerBlock.extractCustomClass(legacy[0]!));
				block.importGridInfo(BurgerBlock.extractGridRatio(legacy[0]!));
				source.after(block.node);
				source.remove();
			}
			// text-image2
			if (legacy.some((element) => element.classList.contains('TextImage2'))) {
				const block = new BurgerBlock('text-image2');
				const { path, popup, caption, alt, ckeditor } = convertTextImage(source);
				void block.types[0]?.import({ path, popup, caption, alt });
				void block.types[1]?.import({ ckeditor });
				block.importOptions(BurgerBlock.extractOptions(legacy[0]!));
				block.importCustomClassList(BurgerBlock.extractCustomClass(legacy[0]!));
				block.importGridInfo(BurgerBlock.extractGridRatio(legacy[0]!));
				source.after(block.node);
				source.remove();
			}
			// image-text2
			if (legacy.some((element) => element.classList.contains('Image2Text2'))) {
				const block = new BurgerBlock('image-text2');
				block.importTypes((i) =>
					convertTextImage(
						source.querySelectorAll<HTMLElement>(
							'.bg-editor-type, .cb-editor-type, [data-bge-type]',
						)[i]!,
					),
				);
				block.importOptions(BurgerBlock.extractOptions(legacy[0]!));
				block.importCustomClassList(BurgerBlock.extractCustomClass(legacy[0]!));
				block.importGridInfo(BurgerBlock.extractGridRatio(legacy[0]!));
				source.after(block.node);
				source.remove();
			}
			// image-text3
			if (legacy.some((element) => element.classList.contains('Image3Text3'))) {
				const block = new BurgerBlock('image-text3');
				block.importTypes((i) =>
					convertTextImage(
						source.querySelectorAll<HTMLElement>(
							'.bg-editor-type, .cb-editor-type, [data-bge-type]',
						)[i]!,
					),
				);
				block.importOptions(BurgerBlock.extractOptions(legacy[0]!));
				block.importCustomClassList(BurgerBlock.extractCustomClass(legacy[0]!));
				block.importGridInfo(BurgerBlock.extractGridRatio(legacy[0]!));
				source.after(block.node);
				source.remove();
			}
			// text-image
			const convertTextImageLink = (el: HTMLElement) => {
				const txtImg = el;
				let data: BgE.IBurgerTypeContentData;
				const version =
					txtImg.querySelector<HTMLElement>('[data-type-version]')?.dataset.typeVersion ||
					'';
				if (
					txtImg.querySelector('[data-bge]') !== null &&
					BgE.versionCheck.gte(version, '2.0.0')
				) {
					data = BurgerType.contentExport(txtImg);
				} else {
					data = {
						path: readLegacyValue(txtImg.querySelector('.bge-image-link-url')),
						link: readLegacyValue(txtImg.querySelector('.bge-image-link-link')),
						caption: txtImg.querySelector('.bge-image-link-caption')?.innerHTML,
						alt: Array.from(
							txtImg.querySelectorAll('.bge-image-link-caption'),
							(element) => element.textContent ?? '',
						).join(''),
						ckeditor: txtImg.querySelector('.TypeCKEditor .bge-ckeditor')?.innerHTML,
					};
				}
				return data;
			};
			// image-text2
			if (legacy.some((element) => element.classList.contains('ImageLink2Text2'))) {
				const block = new BurgerBlock('image-link-text2');
				block.importTypes((i) =>
					convertTextImageLink(
						source.querySelectorAll<HTMLElement>(
							'.bg-editor-type, .cb-editor-type, [data-bge-type]',
						)[i]!,
					),
				);
				block.importOptions(BurgerBlock.extractOptions(legacy[0]!));
				block.importCustomClassList(BurgerBlock.extractCustomClass(legacy[0]!));
				block.importGridInfo(BurgerBlock.extractGridRatio(legacy[0]!));
				source.after(block.node);
				source.remove();
			}
			// image-text3
			if (legacy.some((element) => element.classList.contains('ImageLink3Text3'))) {
				const block = new BurgerBlock('image-link-text3');
				block.importTypes((i) =>
					convertTextImageLink(
						source.querySelectorAll<HTMLElement>(
							'.bg-editor-type, .cb-editor-type, [data-bge-type]',
						)[i]!,
					),
				);
				block.importOptions(BurgerBlock.extractOptions(legacy[0]!));
				block.importCustomClassList(BurgerBlock.extractCustomClass(legacy[0]!));
				block.importGridInfo(BurgerBlock.extractGridRatio(legacy[0]!));
				source.after(block.node);
				source.remove();
			}
			// title
			if (legacy.some((element) => element.classList.contains('Title'))) {
				// BgE/CbE共通
				const block = new BurgerBlock('title');
				void block.types[0]?.import({
					'title-h2': source.querySelector('h2')?.innerHTML,
				});
				block.importOptions(BurgerBlock.extractOptions(legacy[0]!));
				block.importCustomClassList(BurgerBlock.extractCustomClass(legacy[0]!));
				block.importGridInfo(BurgerBlock.extractGridRatio(legacy[0]!));
				source.after(block.node);
				source.remove();
			}
			// title2
			if (legacy.some((element) => element.classList.contains('Title2'))) {
				// CbEにはない
				const block = new BurgerBlock('title2');
				void block.types[0]?.import({
					'title-h3': source.querySelector('h3')?.innerHTML,
				});
				block.importOptions(BurgerBlock.extractOptions(legacy[0]!));
				block.importCustomClassList(BurgerBlock.extractCustomClass(legacy[0]!));
				block.importGridInfo(BurgerBlock.extractGridRatio(legacy[0]!));
				source.after(block.node);
				source.remove();
			}
			// wysiwyg
			if (legacy.some((element) => element.classList.contains('Wysiwyg'))) {
				let ckeditor: string | undefined;
				if (
					legacy.some((element) =>
						element.classList.contains('cb-editor-block-container'),
					)
				) {
					ckeditor = source.querySelector('.TypeCKEditor .cbe-ckeditor')?.innerHTML;
				} else {
					ckeditor = source.querySelector('.TypeCKEditor .bge-ckeditor')?.innerHTML;
				}
				const block = new BurgerBlock('wysiwyg');
				void block.types[0]?.import({ ckeditor });
				block.importOptions(BurgerBlock.extractOptions(legacy[0]!));
				block.importCustomClassList(BurgerBlock.extractCustomClass(legacy[0]!));
				block.importGridInfo(BurgerBlock.extractGridRatio(legacy[0]!));
				source.after(block.node);
				source.remove();
			}
			// wysiwyg2
			if (legacy.some((element) => element.classList.contains('Wysiwyg2'))) {
				let wysiwygL: string | undefined;
				let wysiwygR: string | undefined;
				if (
					legacy.some((element) =>
						element.classList.contains('cb-editor-block-container'),
					)
				) {
					wysiwygL = source.querySelectorAll<HTMLElement>(
						'.TypeCKEditor .cbe-ckeditor',
					)[0]?.innerHTML;
					wysiwygR = source.querySelectorAll<HTMLElement>(
						'.TypeCKEditor .cbe-ckeditor',
					)[1]?.innerHTML;
				} else {
					wysiwygL = source.querySelectorAll<HTMLElement>(
						'.TypeCKEditor .bge-ckeditor',
					)[0]?.innerHTML;
					wysiwygR = source.querySelectorAll<HTMLElement>(
						'.TypeCKEditor .bge-ckeditor',
					)[1]?.innerHTML;
				}
				const block = new BurgerBlock('wysiwyg2');
				void block.types[0]?.import({ ckeditor: wysiwygL });
				void block.types[1]?.import({ ckeditor: wysiwygR });
				block.importOptions(BurgerBlock.extractOptions(legacy[0]!));
				block.importCustomClassList(BurgerBlock.extractCustomClass(legacy[0]!));
				block.importGridInfo(BurgerBlock.extractGridRatio(legacy[0]!));
				source.after(block.node);
				source.remove();
			}
			// youtube
			if (legacy.some((element) => element.classList.contains('Youtube'))) {
				const block = new BurgerBlock('youtube');
				let data: BgE.IBurgerTypeContentData;
				const version =
					source.querySelector<HTMLElement>('[data-type-version]')?.dataset.typeVersion ||
					'';
				if (
					source.querySelector('[data-bge]') !== null &&
					BgE.versionCheck.gte(version, '2.0.0')
				) {
					data = BurgerType.contentExport(source);
				} else {
					const THUMB_URL = '//img.youtube.com/vi/';
					const THUMB_FILE_NAME = '/mqdefault.jpg'; // /0.jpgでも可能
					const url = readLegacyValue(
						source.querySelector('.bge-youtube-url, .cbe-youtube-url'),
					) as string;
					const id = Util.parseYTId(url);
					const thumb = THUMB_URL + id + THUMB_FILE_NAME;
					data = {
						id,
						thumb,
					};
				}
				void block.types[0]?.import(data);
				block.importOptions(BurgerBlock.extractOptions(legacy[0]!));
				block.importCustomClassList(BurgerBlock.extractCustomClass(legacy[0]!));
				block.importGridInfo(BurgerBlock.extractGridRatio(legacy[0]!));
				source.after(block.node);
				source.remove();
			}
			// button
			if (legacy.some((element) => element.classList.contains('Button'))) {
				const block = new BurgerBlock('button');
				void block.types[0]?.import(BurgerType.contentExport(source));
				block.importOptions(BurgerBlock.extractOptions(legacy[0]!));
				block.importCustomClassList(BurgerBlock.extractCustomClass(legacy[0]!));
				block.importGridInfo(BurgerBlock.extractGridRatio(legacy[0]!));
				source.after(block.node);
				source.remove();
			}
		}

		for (const unknown of containerElement.querySelectorAll<HTMLElement>(
			'[data-bgb="unknown"]',
		)) {
			const ckeditor = unknown.querySelector('.bge-ckeditor')?.innerHTML;
			const block = new BurgerBlock('wysiwyg');
			void block.types[0]?.import({ ckeditor });
			block.importOptions(BurgerBlock.extractOptions(unknown));
			block.importCustomClassList(BurgerBlock.extractCustomClass(unknown));
			block.importId(BurgerBlock.extractId(unknown));
			block.importGridInfo(BurgerBlock.extractGridRatio(unknown));
			unknown.after(block.node);
			unknown.remove();
		}

		const message = document.getElementById('ValueMigrationMessage');
		if (message) {
			message.innerHTML =
				'<p>アップデートに成功しました。</p><p>この変更を公開側に反映するには「保存」する必要があります。</p>';
			message.classList.add('bge-vmm--success');
		}
	}
}

/**
 * 値を持たない要素や古い複数選択の値も扱う。
 * @param element
 */
function readLegacyValue(element: Element | null): string | string[] | undefined {
	if (element?.tagName === 'SELECT' && (element as HTMLSelectElement).multiple) {
		return [...(element as HTMLSelectElement).selectedOptions].map(
			(option) => option.value,
		);
	}
	return (element as HTMLInputElement | null)?.value;
}
