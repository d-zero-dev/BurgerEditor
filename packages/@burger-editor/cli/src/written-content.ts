/**
 * The content a handler wrote to a page, carried beside its result. The tools
 * of `agent-tools` mint the next `readToken` from it: reading the file again
 * would hand out a token for whatever somebody else saved in the meantime, and
 * the next write would silently overwrite that.
 *
 * Why not a property of the result: handler results are the CLI's JSON output.
 */
const writtenContents = new WeakMap<object, string>();

/**
 * Attach the content that was written to the result of the handler that wrote it.
 * @param result
 * @param content
 * @example
 * ```ts
 * return withWrittenContent({ path: 'about.html' }, written);
 * ```
 */
export function withWrittenContent<T extends object>(result: T, content: string): T {
	writtenContents.set(result, content);
	return result;
}

/**
 * The content attached to a handler's result.
 * @param result - A result that went through `withWrittenContent`
 * @throws {Error} When the handler attached nothing, i.e. it did not write
 * @example
 * ```ts
 * const readToken = readTokenOfContent(args.path, writtenContentOf(result));
 * ```
 */
export function writtenContentOf(result: object): string {
	const content = writtenContents.get(result);
	if (content === undefined) {
		throw new Error('The handler did not report what it wrote.');
	}
	return content;
}
