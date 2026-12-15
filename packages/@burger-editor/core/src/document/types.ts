/**
 * Result of Front Matter processing
 */
export interface ParsedFrontMatter {
	/** Front Matter data (metadata defined in YAML, etc.) */
	readonly data: Record<string, unknown>;
	/** HTML content excluding Front Matter */
	readonly content: string;
	/** The Front Matter as written in the file, to pass to `stringifyWithFrontMatter` so that untouched values keep their spelling */
	readonly originalFrontMatter?: string;
	/** Whether Front Matter existed */
	readonly hasFrontMatter: boolean;
}

/**
 * File loading result (Front Matter compatible version)
 */
export interface LoadContentResult {
	/** HTML of editable area */
	readonly editableContent: string;
	/** Front Matter data */
	readonly frontMatter: Record<string, unknown>;
	/** Whether Front Matter exists */
	readonly hasFrontMatter: boolean;
}
