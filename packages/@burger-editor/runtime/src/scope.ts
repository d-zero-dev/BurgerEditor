/**
 * The elements matching `selector` in `scope`, `scope` itself included when it is an
 * element. The search stays on its side of shadow boundaries, as `querySelectorAll`
 * does, so the document and each shadow root are separate ranges.
 * @param scope - the range
 * @param selector - a CSS selector
 */
export function elementsIn(
	scope: Document | Element | ShadowRoot,
	selector: string,
): Element[] {
	const found = [...scope.querySelectorAll(selector)];
	if ('matches' in scope && scope.matches(selector)) {
		found.unshift(scope);
	}
	return found;
}

/**
 * Whether `element` is an HTML element. Checked by namespace rather than with
 * `instanceof`, which fails for an element of another window (an iframe)
 * @param element - an element
 */
export function isHTMLElement(element: Element): element is HTMLElement {
	return element.namespaceURI === 'http://www.w3.org/1999/xhtml';
}

/**
 * The document a root belongs to: the root itself when it is a document
 * @param root - a root
 */
export function documentOf(root: Document | Element | ShadowRoot): Document {
	return isDocument(root) ? root : root.ownerDocument;
}

/**
 * Checked by `nodeType` for the same reason as {@link isHTMLElement}
 * @param node - a node
 */
function isDocument(node: Node): node is Document {
	return node.nodeType === Node.DOCUMENT_NODE;
}
