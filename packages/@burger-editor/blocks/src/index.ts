export { items } from './items/items.js';
export { defaultCatalog } from './catalogs/default.js';
export { legacyCatalog } from './catalogs/legacy.js';

export { default as generalCSS } from './general.css';

export {
	BUILT_IN_CAROUSEL_PATTERNS,
	CarouselPatternConfigError,
	resolveCarouselPatterns,
} from './items/carousel/patterns.js';
export type {
	ResolvedCarouselPattern,
	ResolvedCarouselPatterns,
} from './items/carousel/patterns.js';
