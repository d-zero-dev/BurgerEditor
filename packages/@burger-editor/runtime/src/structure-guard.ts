/**
 * Removes the block structures that are put into an item after the runtime
 * starts.
 *
 * The CSS of a published page selects the frames, groups and items of a container
 * with descendant combinators, so it assumes that containers, groups and items
 * never nest. A block structure inside an item gets the styles of the outer block
 * and changes them: its columns, its flex layout, the rows a group spans. The
 * block definitions never nest them, but a script that changes a published page
 * can.
 *
 * It watches; it cannot stop an insertion. The observer is told after the change,
 * in a microtask, so a structure is gone before the next paint, but what a script
 * did in between, such as reading it, has happened.
 *
 * Why not remove every nested structure: saved HTML can hold one (HTML written by
 * hand or by an agent is not checked), and removing it would drop content the page
 * used to show. So only what goes into an item while the runtime runs is removed.
 * What was nested when it started, or came with content added outside items, is
 * the page's own: it stays wherever a script moves it, and when a script writes it
 * again in its place.
 *
 * Why not remove a structure that holds content of the page, such as a block a
 * script moves into an item to build tabs, or content a script wraps in a new one:
 * that would make content the reader saw disappear. It is left, and reported.
 * Where new content and content of the page cannot be told apart, it is left too.
 */
import { documentOf, elementsIn } from './scope.js';

const ATTRIBUTES = [
	'data-bge-container',
	'data-bge-container-frame',
	'data-bge-group',
	'data-bge-item',
];
const STRUCTURE = ATTRIBUTES.map((name) => `[${name}]`).join(', ');
const ITEM = '[data-bge-item]';
/** What `revert()` records for a removal of the element, not of one of its attributes */
const ELEMENT = '';
/**
 * How many changes are reverted before the next task. A script that creates a new
 * structure each time one is removed would go on for ever, in one queue of
 * microtasks
 */
const LIMIT = 1000;

/**
 * The watch of one runtime
 */
export interface StructureGuard {
	/** Handles the changes the observer has not been told of yet */
	flush(): void;
	/**
	 * Takes the block structures nested in the items of `scope` as content the page
	 * saved, which is never removed
	 */
	accept(scope: Document | Element | ShadowRoot): void;
	/** Whether the guard removed `element`, or an ancestor of it, from the page */
	took(element: Element): boolean;
	/** Stops watching */
	stop(): void;
}

/**
 * Watches `root` for block structures put into an item, removes them and reports
 * them with `console.error`. A whole element is removed when it is added; only the
 * attribute when one of `data-bge-container`, `data-bge-container-frame`,
 * `data-bge-group` or `data-bge-item` is added to an element. A structure that
 * holds content of the page is only reported. While the document is loading it
 * starts at `DOMContentLoaded`, so that what the parser adds is taken as saved
 * content.
 * @param root - the range of the runtime
 */
export function guardStructure(root: Document | Element | ShadowRoot): StructureGuard {
	const doc = documentOf(root);
	// The structures nested in items that are the page's own, with the attributes
	// each had then
	const saved = new WeakMap<Element, Set<string>>();
	// The structures the page had at the start, and every node a script has taken
	// out of where it was since: what may be moved into an item without being new
	const ofPage = new WeakSet<Node>();
	const taken = new WeakSet<Node>();
	// What was reverted since the last task, and how many changes that was
	let reverted = new WeakMap<Element, Set<string>>();
	let reverts = 0;
	const observer = new MutationObserver((records) => handle(records));

	const accept = (scope: Document | Element | ShadowRoot) => {
		for (const element of elementsIn(scope, `${ITEM} :is(${STRUCTURE})`)) {
			saved.set(
				element,
				new Set(ATTRIBUTES.filter((name) => element.hasAttribute(name))),
			);
		}
	};

	/**
	 * Whether a node of the page was moved into `element`
	 * @param element
	 */
	const holdsNodeOfPage = (element: Element) => {
		const walker = doc.createTreeWalker(element);
		for (let node = walker.nextNode(); node; node = walker.nextNode()) {
			if (ofPage.has(node)) {
				return true;
			}
		}
		return false;
	};

	/**
	 * Whether `element` holds what was thrown away where it now is: written again as
	 * HTML, the same content comes back as new nodes
	 * @param element
	 * @param gone
	 */
	const holdsThrownAway = (element: Element, gone: readonly Node[] = []) =>
		gone.some((node) => {
			if (isElement(node)) {
				return element.innerHTML.includes(node.outerHTML);
			}
			const text = node.nodeType === Node.TEXT_NODE && node.textContent?.trim();
			return !!text && element.textContent.includes(text);
		});

	/**
	 *
	 * @param records
	 */
	function handle(records: readonly MutationRecord[]) {
		const held = heldBefore(records);
		for (const node of held) {
			// What the guard removed is not the page's
			if (!taken.has(node)) {
				ofPage.add(node);
			}
		}
		// Once each, however many times a script moved it
		const added = [
			...new Set(records.flatMap((record) => [...record.addedNodes])),
		].filter((node) => isElement(node));
		const addedSet = new Set<Node>(added);
		const isNewToPage = (element: Element) => isNew(element, ofPage, addedSet);
		const lost = thrownAway(records, held);
		// Attributes first: an element a script both moved and marked loses only the
		// attribute, since it has none left when its addition is looked at. One that
		// is new to the page is judged as a whole, with its addition
		removeAttributes(records, isNewToPage);
		const kept = removeStructures(added, lost, isNewToPage);
		// What is outside items is the page's own, with the nesting in it, and so is
		// what was left in one. Only now that what is not has been removed
		for (const node of added) {
			if (node.isConnected && !itemAround(node)) {
				// Shown again, it is no longer what the guard took away
				taken.delete(node);
				kept.add(node);
			}
		}
		for (const node of kept) {
			accept(node);
		}
	}

	/**
	 * The nodes of the page these changes threw away, by the parent they were in:
	 * what is written there again may be the same content
	 * @param records
	 * @param held
	 */
	function thrownAway(
		records: readonly MutationRecord[],
		held: Set<Node>,
	): Map<Node, Node[]> {
		const lost = new Map<Node, Node[]>();
		for (const record of records) {
			for (const node of record.removedNodes) {
				if (held.has(node) && !taken.has(node) && !node.isConnected) {
					const nodes = lost.get(record.target) ?? [];
					lost.set(record.target, nodes);
					nodes.push(node);
				}
			}
		}
		return lost;
	}

	/**
	 * The added structures that are saved nesting written again as it was, and the
	 * parents where some of the nesting thrown away is not found again: what comes
	 * there may be it, changed
	 * @param lost
	 * @param added
	 */
	function rewrittenNesting(lost: Map<Node, Node[]>, added: Element[]) {
		const same = new Set<Element>();
		const changed = new Set<Node>();
		for (const [parent, nodes] of lost) {
			const missing = nodes
				.filter((node) => isElement(node))
				.flatMap((node) => outermost(node))
				.filter((element) => saved.has(element))
				.map((element) => element.outerHTML);
			if (missing.length === 0) {
				continue;
			}
			const here = added.filter((node) => node.parentNode === parent);
			for (const element of here.flatMap((node) => outermost(node))) {
				const index = missing.indexOf(element.outerHTML);
				if (index !== -1) {
					missing.splice(index, 1);
					same.add(element);
				}
			}
			if (missing.length > 0) {
				changed.add(parent);
			}
		}
		return { same, changed };
	}

	/**
	 *
	 * @param records
	 * @param isNewToPage
	 */
	function removeAttributes(
		records: readonly MutationRecord[],
		isNewToPage: (element: Element) => boolean,
	) {
		const seen = new Map<Element, Set<string>>();
		for (const record of records) {
			if (record.type !== 'attributes') {
				continue;
			}
			const element = record.target as Element;
			const name = record.attributeName!;
			const names = seen.get(element) ?? new Set<string>();
			seen.set(element, names);
			// Only the first change tells whether the attribute was there before it
			if (names.has(name)) {
				continue;
			}
			names.add(name);
			const item = itemAround(element);
			if (
				item &&
				record.oldValue === null &&
				element.hasAttribute(name) &&
				!saved.get(element)?.has(name) &&
				!isNewToPage(element)
			) {
				removeAttribute(element, item, name);
			}
		}
	}

	/**
	 * @param added
	 * @param lost
	 * @param isNewToPage
	 * @returns what is left in an item, though it has a block structure in it
	 */
	function removeStructures(
		added: Element[],
		lost: Map<Node, Node[]>,
		isNewToPage: (element: Element) => boolean,
	): Set<Element> {
		const kept = new Set<Element>();
		const { same, changed } = rewrittenNesting(lost, added);
		for (const node of added) {
			// An addition outside an item is left alone with all it holds: a whole
			// block, or content replaced by another page's
			const item = itemAround(node);
			if (!item) {
				continue;
			}
			const parent = node.parentNode!;
			for (const element of elementsIn(node, STRUCTURE)) {
				// A new structure is removed, or left, with all that is in it
				const outer = element.parentElement?.closest(STRUCTURE);
				if (
					kept.has(element) ||
					saved.has(element) ||
					!root.contains(element) ||
					(outer && node.contains(outer) && !saved.has(outer))
				) {
					continue;
				}
				if (same.has(element)) {
					kept.add(element);
					continue;
				}
				// Content of the page is not removed: a structure it had, one put
				// around some of it, or what may be it written again
				if (
					!isNewToPage(element) ||
					holdsNodeOfPage(element) ||
					holdsThrownAway(element, lost.get(parent)) ||
					changed.has(parent)
				) {
					kept.add(element);
					// eslint-disable-next-line no-console
					console.error(
						'[BurgerEditor] A block structure holding content of the page was put into an item, and is left:',
						element,
						item,
					);
					continue;
				}
				revert(
					element,
					item,
					ELEMENT,
					'[BurgerEditor] A block structure was put into an item and removed:',
					() => {
						taken.add(element);
						element.remove();
					},
				);
			}
		}
		return kept;
	}

	/**
	 *
	 * @param element
	 * @param item
	 * @param name
	 */
	function removeAttribute(element: Element, item: Element, name: string) {
		revert(
			element,
			item,
			name,
			`[BurgerEditor] ${name} was added to an element in an item and removed:`,
			() => element.removeAttribute(name),
		);
	}

	/**
	 * Reverts one change, unless the element is out of the root. What is back before
	 * the next task was put back by another script answering its removal, and is
	 * left, as is everything once {@link LIMIT} is reached: reverting it again would
	 * go on for ever, in one queue of microtasks, and the page would freeze
	 * @param element - the element changed
	 * @param item - the item it is in
	 * @param kind - the attribute removed, or {@link ELEMENT}
	 * @param message - what to report
	 * @param change - reverts it
	 */
	function revert(
		element: Element,
		item: Element,
		kind: string,
		message: string,
		change: () => void,
	) {
		if (!root.contains(element)) {
			return;
		}
		const kinds = reverted.get(element) ?? new Set<string>();
		if (kinds.has(kind) || reverts >= LIMIT) {
			// eslint-disable-next-line no-console
			console.error(
				kinds.has(kind)
					? '[BurgerEditor] A block structure was put back into an item right after it was removed, and is left:'
					: '[BurgerEditor] Block structures keep being put into items, and are left:',
				element,
				item,
			);
			return;
		}
		reverted.set(element, kinds.add(kind));
		if (reverts++ === 0) {
			setTimeout(() => {
				reverted = new WeakMap();
				reverts = 0;
			});
		}
		change();
		// Take the record of the change itself now. Left for the next notification,
		// it would come first and hide what a script does to the attribute in answer
		handle(observer.takeRecords());
		// eslint-disable-next-line no-console
		console.error(message, element, item);
	}

	const start = () => {
		accept(root);
		// What is outside the root: the document, and the tree of the root itself
		// when that is a shadow tree. A shadow root is not part of the document's
		const trees = [doc, root.getRootNode() as Document | Element | ShadowRoot];
		for (const scope of new Set([...trees, root])) {
			for (const element of elementsIn(scope, STRUCTURE)) {
				ofPage.add(element);
			}
		}
		observer.observe(root, {
			subtree: true,
			childList: true,
			attributeFilter: ATTRIBUTES,
			attributeOldValue: true,
		});
		// What a script moves in from outside the root was on the page too
		for (const tree of new Set(trees)) {
			if (tree !== root) {
				observer.observe(tree, { subtree: true, childList: true });
			}
		}
	};
	if (doc.readyState === 'loading') {
		// A library cannot choose how the page loads its script
		// eslint-disable-next-line no-restricted-syntax
		doc.addEventListener('DOMContentLoaded', start, { once: true });
	} else {
		start();
	}

	return {
		flush: () => handle(observer.takeRecords()),
		accept,
		took(element) {
			for (let node: Node | null = element; node; node = node.parentNode) {
				if (taken.has(node)) {
					return true;
				}
			}
			return false;
		},
		stop() {
			observer.disconnect();
			doc.removeEventListener('DOMContentLoaded', start);
		},
	};
}

/**
 * The nodes that were somewhere before these changes: the first record that lists
 * one of them takes it out
 * @param records - the changes of one notification
 */
function heldBefore(records: readonly MutationRecord[]): Set<Node> {
	const added = new Set<Node>();
	const held = new Set<Node>();
	for (const record of records) {
		for (const node of record.removedNodes) {
			if (!added.has(node)) {
				held.add(node);
			}
		}
		for (const node of record.addedNodes) {
			added.add(node);
		}
	}
	return held;
}

/**
 * Whether `element` came to the page with these changes: walking up from it, an
 * added element is met before a node of the page. What a script moves into a new
 * element was on the page
 * @param element - an element
 * @param ofPage - the nodes of the page
 * @param added - the elements the changes added
 */
function isNew(element: Element, ofPage: WeakSet<Node>, added: Set<Node>): boolean {
	for (let node: Node | null = element; node; node = node.parentNode) {
		if (ofPage.has(node)) {
			return false;
		}
		if (added.has(node)) {
			return true;
		}
	}
	return false;
}

/**
 * The block structures in `scope`, itself included, that are not inside another one
 * in it
 * @param scope - an element
 */
function outermost(scope: Element): Element[] {
	return elementsIn(scope, STRUCTURE).filter((element) => {
		const outer = element.parentElement?.closest(STRUCTURE);
		return !outer || !scope.contains(outer);
	});
}

/**
 * The item `element` is inside, `element` itself not counted
 * @param element - an element
 */
function itemAround(element: Element): Element | null {
	return element.parentElement?.closest(ITEM) ?? null;
}

/**
 * Checked by `nodeType`, which works for a node of another window (an iframe)
 * @param node - a node
 */
function isElement(node: Node): node is Element {
	return node.nodeType === Node.ELEMENT_NODE;
}
