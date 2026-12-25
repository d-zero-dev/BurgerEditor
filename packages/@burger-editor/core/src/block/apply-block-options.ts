import type { BlockData } from '../types.js';
import type { BurgerBlock } from './block.js';
import type { ContainerFrameSemantics, ContainerProps, ContainerType } from './types.js';

import { GRID_REPEAT_MIN_INLINE_SIZE_CATEGORY } from '../const.js';

import { containerTypeOfCategory } from './parse-style-option-name.js';

const STYLE_FIELD_PREFIX = 'bge-options-style-';

/**
 * Apply the block options dialog's submitted form data to a block.
 * All options — including the frame semantics (div/ul/ol) — take effect
 * only here, so closing the dialog without submitting leaves the block
 * untouched.
 *
 * The dialog does not render every field for every block, so a layout or style
 * field the form does not carry keeps the block's current value. The linkarea
 * checkbox, classes and ID are always rendered, so without them the block has
 * none. A value with no effect on the resulting layout is not written: grid
 * settings on a container that is not a grid, the wrap width of a grid with a
 * fixed column count, and so on.
 * @param block - The block to update
 * @param formData - The submitted `bge-options-*` form data
 * @example
 * ```ts
 * // フォーム側は `bge-options-<name>` 規約のname属性を持つ:
 * // bge-options-container-type / bge-options-frame-semantics /
 * // bge-options-columns / bge-options-classes / bge-options-id /
 * // bge-options-style-<category> など
 * const formData = new FormData(optionsFormElement);
 * applyBlockOptions(block, formData);
 * engine.save();
 * ```
 */
export function applyBlockOptions(block: BurgerBlock, formData: FormData) {
	const field = (name: string) => formData.get(name)?.toString() ?? null;

	const currentOptions = block.exportOptions();
	const current = currentOptions.containerProps;

	const type =
		(field('bge-options-container-type') as ContainerType | null) ??
		current.type ??
		'inline';

	const frameSemanticsInput = field('bge-options-frame-semantics');
	const currentFrameSemantics = current.frameSemantics ?? 'div';
	const frameSemantics = isContainerFrameSemantics(frameSemanticsInput)
		? frameSemanticsInput
		: currentFrameSemantics;

	// タグの再構築はchangeFrameSemanticsのみが担う（importOptionsは
	// data-bge-container属性文字列を書くだけ）。属性を書く前にタグを
	// 確定させ、最終的なDOM要素に属性が乗るようにする
	if (frameSemantics !== currentFrameSemantics) {
		block.changeFrameSemantics(frameSemantics);
	}

	const autoRepeat =
		type === 'grid'
			? ((field('bge-options-auto-repeat') as ContainerProps['autoRepeat'] | null) ??
				current.autoRepeat ??
				'fixed')
			: 'fixed';
	const columns = field('bge-options-columns');
	const classes = field('bge-options-classes');
	const id = field('bge-options-id');

	const submittedStyles = formData
		.keys()
		.toArray()
		.filter((key) => key.startsWith(STYLE_FIELD_PREFIX))
		.map((key) => [key.slice(STYLE_FIELD_PREFIX.length), field(key) ?? ''] as const);
	const style = Object.fromEntries(
		Object.entries({
			...currentOptions.style,
			...Object.fromEntries(submittedStyles),
		}).filter(([category]) => hasEffect(category, type, autoRepeat)),
	);

	const newOptions: Partial<BlockData> = {
		containerProps: {
			...current,
			type,
			frameSemantics,
			autoRepeat,
			columns:
				type === 'grid' ? (columns ? Number(columns) : (current.columns ?? null)) : null,
			justify:
				type === 'inline'
					? ((field('bge-options-justify') as ContainerProps['justify']) ??
						current.justify ??
						null)
					: null,
			align:
				type === 'inline'
					? ((field('bge-options-align') as ContainerProps['align']) ??
						current.align ??
						null)
					: null,
			wrap: type === 'inline' ? (current.wrap ?? null) : null,
			float:
				type === 'float'
					? ((field('bge-options-float') as ContainerProps['float']) ??
						current.float ??
						null)
					: null,
			linkarea: field('bge-options-linkarea') === 'true',
		},
		classList:
			classes
				?.split(/\s+/)
				.map((cls) => cls.trim())
				.filter((cls) => !!cls) ?? [],
		id: id?.trim() || null,
		style,
	};

	block.importOptions(newOptions);
}

/**
 * Whether a style option category has an effect on a block of this layout.
 * @param category - Style option category
 * @param type - Container type of the block
 * @param autoRepeat - Column auto-repeat of the block
 */
function hasEffect(
	category: string,
	type: ContainerType,
	autoRepeat: ContainerProps['autoRepeat'],
) {
	if (category === GRID_REPEAT_MIN_INLINE_SIZE_CATEGORY) {
		return type === 'grid' && autoRepeat !== 'fixed';
	}
	const categoryType = containerTypeOfCategory(category);
	return categoryType === null || categoryType === type;
}

/**
 * Narrow a form value to a valid frame semantics keyword.
 * @param value - The raw form value (or null when the field is absent, e.g.
 * the select is not rendered for float/immutable containers)
 * @returns Whether the value is 'div', 'ul' or 'ol'
 */
function isContainerFrameSemantics(
	value: string | null,
): value is ContainerFrameSemantics {
	return value === 'div' || value === 'ul' || value === 'ol';
}
