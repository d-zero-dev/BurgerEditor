import type { IGridInfo, IScheduledPublishing } from '../BurgerBlock.js';

import * as BgE from '../../BgE.js';
import BlockOption from '../BlockOption.js';
import Util from '../Util.js';

import EditorDialog from './EditorDialog.js';

/**
 * ブロック単位の設定ダイアログ（オプションクラス・独自クラス・ID・グリッド比・時限公開）。
 * タイプのコンテンツデータとは独立した、ブロックレベルの見た目・挙動設定を編集する。
 */
export default class BlockConfigDialog extends EditorDialog {
	/**
	 * ブロックオプション設定
	 */
	#options: { [optionName: string]: BlockOption } = {};

	/**
	 * コンストラクタ
	 * @param el 編集ダイアログの要素
	 */
	constructor(el: HTMLElement | null) {
		super(el, {
			buttons: {
				// 「キャンセル」ボタンを押すと closeメソッドが発火
				close: 'キャンセル',
				// 「完了」ボタンを押すと completeメソッドが発火
				complete: '完了',
			},
		});

		if (BgE.config.blockClassOption) {
			for (const optionName of Object.keys(BgE.config.blockClassOption)) {
				const optionValues = BgE.config.blockClassOption[optionName];
				if (!optionValues) {
					continue;
				}
				const option: BlockOption = new BlockOption(optionName, optionValues);
				this.#options[optionName] = option;
			}
		}

		if (!el) {
			return;
		}

		for (const input of el.querySelectorAll<HTMLInputElement>(
			'[data-bge-block-option-scheduled-publishing]',
		)) {
			input.type = input.dataset.bgeBlockOptionScheduledPublishing?.endsWith('-time')
				? 'time'
				: 'date';
		}

		// 項目の表示非表示
		if (BgE.config.setting && BgE.config.setting.publishTimer) {
			for (const area of this.el.querySelectorAll<HTMLElement>(
				'[data-bge-block-option-scheduled-publishing-area]',
			))
				area.hidden = false;
		}
	}

	/**
	 * ダイアログに入力された独自クラスを取得
	 */
	#exportCustomClassList(): string[] {
		const input = this.el.querySelector<HTMLInputElement>(
			'[data-bge-block-option-custom-class] [data-bge-block-option-input]',
		);
		const classListString: string = input?.value ?? '';
		const classList = classListString.split(/\s+/);
		const optimizedClassList: string[] = [];
		const invalidClassList: string[] = [];
		for (const className of classList) {
			if (className !== '' && !optimizedClassList.includes(className)) {
				if (Util.isValidAsClassName(className)) {
					optimizedClassList.push(className);
				} else {
					invalidClassList.push(className);
				}
			}
		}
		if (invalidClassList.length > 0) {
			alert(
				`以下のクラス名は使用できない文字を含むため除外されます。\n${invalidClassList.join('\n')}`,
			);
		}
		return optimizedClassList;
	}
	/**
	 * ダイアログのグリッド情報を取得
	 *
	 */
	#exportGridInfo() {
		const gridRatio = this.el.querySelector<HTMLInputElement>('[name=bge-grid-ratio]'); // ブロック編集ダイアロググリッド比
		const gridRatioSP = this.el.querySelector<HTMLInputElement>(
			'[name=bge-sp-grid-ratio]',
		); // ブロック編集ダイアロググリッド比
		const gridSPEnabled = this.el.querySelector<HTMLInputElement>(
			'[name=bge-sp-grid-ratio-enabled]',
		);
		const normalRatio = Number(gridRatio?.value);
		const spRatio = Number(gridRatioSP?.value);
		const spEnabled = gridSPEnabled?.checked ?? false;
		const gridInfo: IGridInfo = {
			normalRatio,
			spRatio,
			spEnabled,
		};
		return gridInfo;
	}
	/**
	 * ダイアログに入力されたIDを取得
	 */
	#exportId() {
		const input = this.el.querySelector<HTMLInputElement>(
			'[data-bge-block-option-id] [data-bge-block-option-input]',
		);
		const idValue = (input?.value ?? '').trim();
		if (!idValue) {
			return '';
		}
		const id = BgE.BLOCK_ID_PREFIX + idValue;
		// 使用可能文字チェック
		if (!/^[\w.:-]+$/.test(id)) {
			alert(`"${id}" はid属性として使用できない文字が含まれています。`);
			return '';
		}
		const currentBlock = BgE.editor.getCurrentBlock();
		if (document.getElementById(id) && currentBlock && currentBlock.id !== id) {
			alert(`"${id}" は既に定義されています。`);
			return '';
		}
		return `${id}`;
	}
	/**
	 * ダイアログで選択されたオプションを取得
	 */
	#exportOption(): BlockOption[] {
		const blockOptions: BlockOption[] = [];
		for (const select of this.el.querySelectorAll<HTMLSelectElement>(
			'[data-bge-block-option-select-box]',
		)) {
			const option = BlockOption.getOption(select.value);
			if (option) blockOptions.push(option);
		}
		return blockOptions;
	}
	/**
	 * ダイアログの公開期間設定を取得
	 *
	 */
	#exportScheduledPublishing() {
		const _publishDatetime: [string | null, string | null] = [null, null];
		const _unpublishDatetime: [string | null, string | null] = [null, null];
		for (const input of this.el.querySelectorAll<HTMLInputElement>(
			'[data-bge-block-option-scheduled-publishing]',
		)) {
			const type = input.dataset.bgeBlockOptionScheduledPublishing;
			const value = input.value;
			if (!value) continue;
			switch (type) {
				case 'publish-date': {
					_publishDatetime[0] = value.replaceAll('-', '/');
					break;
				}
				case 'publish-time': {
					_publishDatetime[1] = value;
					break;
				}
				case 'unpublish-date': {
					_unpublishDatetime[0] = value.replaceAll('-', '/');
					break;
				}
				case 'unpublish-time': {
					_unpublishDatetime[1] = value;
					break;
				}
			}
		}
		const publishDatetime =
			_publishDatetime[0] && _publishDatetime[1]
				? _publishDatetime.join(' ')
				: _publishDatetime[0];
		const unpublishDatetime =
			_unpublishDatetime[0] && _unpublishDatetime[1]
				? _unpublishDatetime.join(' ')
				: _unpublishDatetime[0];
		const scheduledPublishing: IScheduledPublishing = {
			publishDatetime: publishDatetime || null,
			unpublishDatetime: unpublishDatetime || null,
		};
		return scheduledPublishing;
	}
	/**
	 * 独自クラスをダイアログに反映させる
	 * @param classList
	 */
	#importCustomClassList(classList: string[]) {
		const input = this.el.querySelector<HTMLInputElement>(
			'[data-bge-block-option-custom-class] [data-bge-block-option-input]',
		);
		if (input) input.value = classList.join(' ');
	}
	/**
	 * グリッド情報をダイアログに反映
	 * @param gridInfo
	 */
	#importGridInfo(gridInfo: IGridInfo) {
		const currentBlock = BgE.editor.getCurrentBlock();
		if (!currentBlock) {
			// eslint-disable-next-line no-console
			console.warn('BgE.editor.getCurrentBlock() is null.');
			return;
		}

		const gridChanger = this.el.querySelector<HTMLElement>('[data-bge-grid-changer]');
		if (gridChanger)
			gridChanger.hidden = !currentBlock.node.querySelector('[data-bge-grid-changeable]');
		if (!gridChanger || gridChanger.hidden) return;

		const gridRatio = this.el.querySelector<HTMLInputElement>('[name=bge-grid-ratio]');
		const gridRatioSP = this.el.querySelector<HTMLInputElement>(
			'[name=bge-sp-grid-ratio]',
		);
		const gridSPEnabled = this.el.querySelector<HTMLInputElement>(
			'[name=bge-sp-grid-ratio-enabled]',
		);
		if (gridRatio) gridRatio.value = String(gridInfo.normalRatio);
		if (gridRatioSP && gridSPEnabled) {
			if (gridInfo.spEnabled) gridRatioSP.value = String(gridInfo.spRatio);
			gridSPEnabled.checked = gridInfo.spEnabled;
			gridRatioSP.disabled = !gridInfo.spEnabled;
			gridSPEnabled.addEventListener('change', () => {
				gridRatioSP.disabled = !gridSPEnabled.checked;
			});
		}
	}
	/**
	 * 独自クラスをダイアログに反映させる
	 * @param id
	 */
	#importId(id: string) {
		if (!id) {
			return;
		}
		id = id.replace(new RegExp(`^${BgE.BLOCK_ID_PREFIX}`), '');
		const input = this.el.querySelector<HTMLInputElement>(
			'[data-bge-block-option-id] [data-bge-block-option-input]',
		);
		if (input) input.value = id;
	}
	/**
	 * オプションをダイアログに反映させる
	 * @param blockOptions
	 */
	#importOption(blockOptions: BlockOption[]) {
		for (const set of this.el.querySelectorAll<HTMLElement>('[data-bge-block-option]')) {
			const option = this.#options[set.dataset.bgeBlockOption ?? ''];
			const select = set.querySelector<HTMLSelectElement>(
				'[data-bge-block-option-select-box]',
			);
			if (!option || !select) continue;
			select.add(new Option('指定なし', ''));
			for (const info of option.classList) {
				const selected = blockOptions.some(
					(block) => block.currentClass?.className === info.className,
				);
				select.add(new Option(info.label, info.className, false, selected));
			}
		}
	}

	#importScheduledPublishing(scheduledPublishing: IScheduledPublishing) {
		for (const [mode, datetime] of [
			['publish', scheduledPublishing.publishDatetime],
			['unpublish', scheduledPublishing.unpublishDatetime],
		]) {
			if (!datetime) continue;
			const [date, time = '00:00'] = datetime.split(/[ T]/);
			const dateInput = this.el.querySelector<HTMLInputElement>(
				`[data-bge-block-option-scheduled-publishing="${mode}-date"]`,
			);
			const timeInput = this.el.querySelector<HTMLInputElement>(
				`[data-bge-block-option-scheduled-publishing="${mode}-time"]`,
			);
			if (dateInput && date) {
				const parts = date.split('/');
				const normalized =
					parts.length === 3 && parts[2]?.length === 4
						? [parts[2], parts[0], parts[1]]
						: parts;
				dateInput.value =
					normalized.length === 3
						? normalized.map((part) => part?.padStart(2, '0')).join('-')
						: date;
			}
			if (timeInput) timeInput.value = time.padStart(5, '0');
		}
	}

	/**
	 * 編集ダイアログを開いた時の処理
	 *
	 * override前提
	 *
	 */
	protected override _close() {
		const gridChanger = this.el.querySelector<HTMLElement>('[data-bge-grid-changer]');
		if (gridChanger) gridChanger.hidden = true;
		BgE.save();
	}

	/**
	 * 編集ダイアログを開いた時の処理
	 * @override
	 */
	protected override _open() {
		this.reset();

		const currentBlock = BgE.editor.getCurrentBlock();
		if (currentBlock) {
			this.#importOption(currentBlock.exportOptions());
			this.#importCustomClassList(currentBlock.exportCustomClassList());
			this.#importId(currentBlock.exportId());
			this.#importGridInfo(currentBlock.exportGridInfo());
			this.#importScheduledPublishing(currentBlock.exportScheduledPublishing());
		}
	}

	/**
	 * 編集完了時に実行する
	 */
	override complete() {
		const currentBlock = BgE.editor.getCurrentBlock();
		if (currentBlock) {
			currentBlock.importOptions(this.#exportOption());
			currentBlock.importCustomClassList(this.#exportCustomClassList());
			currentBlock.importId(this.#exportId());
			currentBlock.importGridInfo(this.#exportGridInfo());
			currentBlock.importScheduledPublishing(this.#exportScheduledPublishing());
		}

		this.close();
	}

	/**
	 * 編集ダイアログ内の入力内容を空にする
	 */
	override reset() {
		super.reset();
		for (const select of this.el.querySelectorAll('[data-bge-block-option-select-box]'))
			select.replaceChildren();
	}
}
