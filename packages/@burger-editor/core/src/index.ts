export type * from './types.js';
export type * from './block/types.js';
export type * from './item/types.js';
export type * from './document/types.js';

export { BurgerBlock } from './block/block.js';
export { BurgerEditorEngine } from './engine/engine.js';
export { Item } from './item/item.js';
export { createItem } from './item/create-item.js';
export { applyBlockOptions } from './block/apply-block-options.js';
export { dataToHtml as itemImport } from './item/data-to-html.js';
export { dataFromHtml as itemExport } from './item/data-from-html.js';
export { normalizeItemData } from './item/normalize-item-data.js';
export { validateItemData, validateItemHtml } from './item/validate-item-data.js';
export { importItemHtml } from './item/import-item-html.js';
export { normalizeItemHtml } from './item/normalize-item-html.js';
export { render } from './render.js';
export { withConfigDefaults } from './config-defaults.js';
export { CommandBus, COMMAND_BUS_ID } from './command/command-bus.js';
export { BGE_COMMAND } from './command/commands.js';
export type { BgeCommand } from './command/commands.js';
export type { CommandName, CommandHandler } from './command/command-bus.js';
export type { BurgerCommandEvent } from './command/types.js';
export { UIStateStore } from './engine/ui-state.js';
export type { UIState, OpenDialogState } from './engine/ui-state.js';
export { beginProcessing } from './engine/processing-scope.js';
export type { ProcessingHost } from './engine/processing-scope.js';
export type { EditableContent } from './editable-content.js';
export { highlightElement } from './block/highlight.js';
export type { HighlightOptions } from './block/highlight.js';
export {
	applyLiveBlockOp,
	DisabledBlockError,
	getLiveBlockIndex,
	listLiveBlocks,
} from './engine/live-block-ops.js';
export type {
	ApplyLiveBlockOpOptions,
	ApplyLiveBlockOpResult,
} from './engine/live-block-ops.js';
export * from './const.js';
export * from './utils/find-value-pattern-from-array.js';
export { exportStyleOptions } from './block/export-style-options.js';
export {
	getCustomProperties,
	getRepeatMinInlineSizeVariants,
} from './dom-helpers/get-custom-properties.js';
export { editorStylesheetTexts } from './dom-helpers/editor-stylesheet-texts.js';
export { getBlockAtPosition } from './get-block-at-position.js';
export { parseHTMLToBlockData } from './block/parse-html-to-definition.js';
export { createBgeEvent } from './event/create-bge-event.js';
export type { BurgerEditorEvent } from './event/create-bge-event.js';

// Document helpers (Front Matter / editable area extraction)
export { NoEditableAreaError } from './document/no-editable-area-error.js';
export {
	parseFrontMatter,
	stringifyWithFrontMatter,
	isFrontMatterChanged,
	JavaScriptFrontMatterError,
} from './document/front-matter.js';
export {
	collectCandidateSelectors,
	isFullHtmlDocument,
	extractContentFromHtml,
	updateHtmlContent,
} from './document/html-detection.js';

// Block-level operations on HTML strings
export type { ListedBlock } from './block/block-ops.js';
export {
	listBlocks,
	getBlock,
	insertBlock,
	replaceBlock,
	deleteBlock,
	moveBlock,
	duplicateBlock,
} from './block/block-ops.js';
