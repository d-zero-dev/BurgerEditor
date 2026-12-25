import type { BurgerBlock } from '@burger-editor/core';

import { GRID_REPEAT_MIN_INLINE_SIZE_CATEGORY } from '@burger-editor/core';
import { useId, useMemo, useState } from 'react';

import { useEngine } from '../engine-context.js';

const containerTypeLabel = {
	grid: 'グリッド',
	inline: '横並び',
	float: '左右折り返し',
} as const;

/**
 * Block options dialog content. Values are read out of the dialog form
 * on submit (uncontrolled, `name="bge-options-*"`); only the fields that
 * drive conditional rendering are controlled.
 * @param root0
 * @param root0.block
 * @example
 * ```tsx
 * <EditorDialog
 * 	name="options"
 * 	open={block !== null}
 * 	onClose={close}
 * 	action={(formData) => applyBlockOptions(block, formData)}
 * 	buttons={{ close: 'キャンセル', complete: '決定' }}>
 * 	{block ? <BlockOptions block={block} /> : null}
 * </EditorDialog>
 * ```
 */
export function BlockOptions({ block }: { readonly block: BurgerBlock }) {
	const engine = useEngine();
	const currentBlock = block;
	// 同一documentに複数のブロックオプションダイアログが存在してもaria-*の
	// 参照先が混線しないよう、ハードコードIDではなくuseIdで一意化する
	const uid = useId();

	const [options] = useState(() => currentBlock.exportOptions());
	// コンテナタイプや列の自動調整を切り替えると、配置のラジオとスタイルの select は
	// 作り直されるので、選んだ値は state で持つ。非制御だと、切り替えて戻すと保存値に戻る
	const [currentJustify, setCurrentJustify] = useState(options.containerProps.justify);
	const [currentAlign, setCurrentAlign] = useState(options.containerProps.align);
	const [chosenStyles, setChosenStyles] = useState<Record<string, string>>({});
	const chooseStyle = (category: string, value: string) => {
		setChosenStyles((styles) => ({ ...styles, [category]: value }));
	};

	const [currentColumns, setCurrentColumns] = useState(
		options.containerProps.columns ?? 1,
	);
	const [currentContainerType, setCurrentContainerType] = useState(
		options.containerProps.type,
	);
	const [currentFrameSemantics, setCurrentFrameSemantics] = useState(
		options.containerProps.frameSemantics,
	);
	const [currentAutoRepeat, setCurrentAutoRepeat] = useState(
		options.containerProps.autoRepeat ?? 'fixed',
	);

	const itemCount = currentBlock.items.length;

	// floatタイプは変更不可なので、元のタイプを使用
	const effectiveContainerType =
		options.containerProps.type === 'float'
			? options.containerProps.type
			: currentContainerType;

	// CSSOM全走査は高コストなので、コンテナタイプが変わったときだけ読み直す
	const cssProps = useMemo(
		() => engine.getCustomProperties(effectiveContainerType),
		[engine, effectiveContainerType],
	);
	// 折り返し基準幅もスタイルオプションの 1 つだが、列の自動調整をする grid で
	// しか効かないので、その欄に出す
	const wrapWidth = cssProps.get(GRID_REPEAT_MIN_INLINE_SIZE_CATEGORY);
	const styleCategories = [...cssProps.values()].filter(
		(category) => category.id !== GRID_REPEAT_MIN_INLINE_SIZE_CATEGORY,
	);

	return (
		<>
			<fieldset>
				<legend>コンテナ特性</legend>
				{options.containerProps.immutable || options.containerProps.type === 'float' ? (
					<label>
						<span>コンテナタイプ</span>
						<output>
							{containerTypeLabel[options.containerProps.type ?? 'inline']} (
							{options.containerProps.type ?? 'inline'})
						</output>
					</label>
				) : (
					<label>
						<span>コンテナタイプ</span>
						<select
							name="bge-options-container-type"
							value={currentContainerType}
							onChange={(e) => {
								setCurrentContainerType(e.currentTarget.value as 'grid' | 'inline');
							}}>
							<option value="grid">{containerTypeLabel.grid}</option>
							<option value="inline">{containerTypeLabel.inline}</option>
						</select>
					</label>
				)}
				{!options.containerProps.immutable && options.containerProps.type !== 'float' ? (
					<label>
						<span>セマンティック要素</span>
						<select
							name="bge-options-frame-semantics"
							value={currentFrameSemantics}
							onChange={(e) => {
								setCurrentFrameSemantics(e.currentTarget.value as 'div' | 'ul' | 'ol');
							}}>
							<option value="div">div（汎用）</option>
							<option value="ul">ul（順序なしリスト）</option>
							<option value="ol">ol（順序ありリスト）</option>
						</select>
					</label>
				) : null}
				{effectiveContainerType === 'inline' &&
				!(options.containerProps.immutable && itemCount === 1) ? (
					<>
						<div role="radiogroup" aria-labelledby={`${uid}-justify`}>
							<div id={`${uid}-justify`}>横方向配置</div>
							{(
								[
									['center', '中央寄せ'],
									['start', '左寄せ'],
									['end', '右寄せ'],
									['between', '両端寄せ'],
									['around', '要素間余白均等'],
									['evenly', '要素間均等'],
								] as const
							).map(([value, label]) => (
								<label key={value}>
									<input
										type="radio"
										name="bge-options-justify"
										value={value}
										checked={currentJustify === value}
										onChange={() => {
											setCurrentJustify(value);
										}}
									/>
									<span>{label}</span>
								</label>
							))}
						</div>
						<div role="radiogroup" aria-labelledby={`${uid}-align`}>
							<div id={`${uid}-align`}>縦向配置</div>
							{(
								[
									['align-center', '垂直中央寄せ'],
									['align-start', '上寄せ'],
									['align-end', '下寄せ'],
									['align-stretch', '伸縮'],
									['align-baseline', 'ベースライン'],
								] as const
							).map(([value, label]) => (
								<label key={value}>
									<input
										type="radio"
										name="bge-options-align"
										value={value}
										checked={currentAlign === value}
										onChange={() => {
											setCurrentAlign(value);
										}}
									/>
									<span>{label}</span>
								</label>
							))}
						</div>
					</>
				) : null}
				{effectiveContainerType === 'grid' ? (
					options.containerProps.immutable || options.containerProps.type === 'float' ? (
						<p>このブロックはコンテナタイプを変更できません。</p>
					) : (
						<>
							<label>
								<span>列の自動調整</span>
								<select
									name="bge-options-auto-repeat"
									value={currentAutoRepeat}
									onChange={(e) => {
										setCurrentAutoRepeat(
											e.currentTarget.value as 'fixed' | 'auto-fill' | 'auto-fit',
										);
									}}>
									<option value="fixed">固定列数</option>
									<option value="auto-fill">auto-fill（空白保持）</option>
									<option value="auto-fit">auto-fit（空白最小）</option>
								</select>
							</label>
							{currentAutoRepeat === 'fixed' ? (
								<span>
									<label>
										<span>基準列数</span>
										<input
											id={`${uid}-columns`}
											name="bge-options-columns"
											type="range"
											value={currentColumns}
											onChange={(e) => {
												setCurrentColumns(e.currentTarget.valueAsNumber);
											}}
											min="1"
											max="5"
										/>
									</label>
									{/* output を label の内側に置くと implicit label が output に奪われる */}
									<output htmlFor={`${uid}-columns`}>{currentColumns}</output>
								</span>
							) : null}
							{currentAutoRepeat !== 'fixed' && wrapWidth ? (
								<StyleOptionSelect
									label="折り返し基準幅"
									category={wrapWidth}
									current={options.style?.[wrapWidth.id]}
									chosen={chosenStyles[wrapWidth.id]}
									onChoose={chooseStyle}
								/>
							) : null}
						</>
					)
				) : null}
				{effectiveContainerType === 'float' ? (
					<div role="radiogroup" aria-labelledby={`${uid}-float`}>
						<div id={`${uid}-float`}>回り込み</div>
						{(
							[
								['start', '左寄せ'],
								['end', '右寄せ'],
							] as const
						).map(([value, label]) => (
							<label key={value}>
								<input
									type="radio"
									name="bge-options-float"
									value={value}
									defaultChecked={options.containerProps.float === value}
								/>
								<span>{label}</span>
							</label>
						))}
					</div>
				) : null}
				<label>
					<input
						type="checkbox"
						name="bge-options-linkarea"
						value="true"
						defaultChecked={options.containerProps.linkarea ?? false}
					/>
					<span>リンクエリア機能を有効にする</span>
				</label>
			</fieldset>

			{styleCategories.length > 0 ? (
				<fieldset>
					<legend>ブロックのスタイル拡張</legend>

					{styleCategories.map((category) => (
						<StyleOptionSelect
							key={category.id}
							label={category.name}
							category={category}
							current={options.style?.[category.id]}
							chosen={chosenStyles[category.id]}
							onChoose={chooseStyle}
						/>
					))}
				</fieldset>
			) : null}

			<label>
				<span>独自class設定</span>
				<input
					type="text"
					name="bge-options-classes"
					defaultValue={options.classList?.join(' ') ?? ''}
					aria-describedby={`${uid}-classes-desc`}
				/>
			</label>
			<small id={`${uid}-classes-desc`}>
				複数指定する場合はスペース（空白文字）で区切ってください。
			</small>

			<label>
				<span>
					ID設定: <code>bge-</code>
				</span>
				<input
					name="bge-options-id"
					type="text"
					defaultValue={options.id ?? ''}
					aria-describedby={`${uid}-id-desc`}
				/>
			</label>
			<small id={`${uid}-id-desc`}>
				アンカーリンク用のID属性を設定します。実際のIDは<code>bge-</code>
				が自動的に先頭に付加されます。
			</small>
		</>
	);
}

/**
 * Select of one style option category. Submitting it untouched keeps what the
 * block has: a saved value is sent as its own name even when it is the
 * default, a saved value the stylesheets no longer offer stays selected as an
 * extra choice, and a category without a CSS default has a "no value" choice.
 * `@@default`, which `importOptions` writes nothing for, is sent for a block
 * without a value and when the author switches to the default.
 * @param root0
 * @param root0.label
 * @param root0.category
 * @param root0.category.id
 * @param root0.category.properties
 * @param root0.current - The value saved on the block
 * @param root0.chosen - The value chosen while the dialog is open
 * @param root0.onChoose - Called with the category and the newly chosen value
 */
function StyleOptionSelect({
	label,
	category,
	current,
	chosen,
	onChoose,
}: {
	readonly label: string;
	readonly category: {
		readonly id: string;
		readonly properties: ReadonlyMap<
			string,
			{ readonly value: string; readonly isDefault: boolean }
		>;
	};
	readonly current: string | undefined;
	readonly chosen: string | undefined;
	readonly onChoose: (category: string, value: string) => void;
}) {
	const properties = [...category.properties];
	const isUnknown = current !== undefined && !category.properties.has(current);
	const hasDefault = properties.some(([, data]) => data.isDefault);

	return (
		<label>
			<span>{label}</span>
			<select
				name={`bge-options-style-${category.id}`}
				value={chosen ?? current ?? '@@default'}
				onChange={(e) => {
					onChoose(category.id, e.currentTarget.value);
				}}>
				{isUnknown ? <option value={current}>{`${current}（未定義）`}</option> : null}
				{hasDefault ? null : <option value="@@default">指定なし</option>}
				{properties.map(([key, data]) => (
					<option
						key={key}
						value={
							data.isDefault && key !== current ? '@@default' : key
						}>{`${key} (${data.value})`}</option>
				))}
			</select>
		</label>
	);
}
