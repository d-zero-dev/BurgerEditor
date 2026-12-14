/**
 * The per-document registry of running runtimes, shared by every copy of the
 * runtime on a page.
 *
 * Two bundles that each include the runtime have their own module state, so a
 * module-level `WeakMap` cannot stop them from managing the same DOM. The registry
 * is kept on the `Document` under a `Symbol.for()` key, which every copy finds. It
 * holds only the managed root, an owner token and the public handle: no internal
 * function or callback is shared, so copies of different versions do not depend on
 * each other's internals.
 *
 * `PROTOCOL` is the version of this shape, not of the package. Change it only when
 * the shape changes; a copy that finds another protocol refuses to start instead of
 * guessing.
 */
import type { BurgerEditorRuntime } from './types.js';

import { documentOf } from './scope.js';

const REGISTRY_KEY = Symbol.for('@burger-editor/runtime/registry');
const PROTOCOL = 1;

interface RegistryEntry {
	readonly root: Document | Element | ShadowRoot;
	readonly token: object;
	readonly runtime: BurgerEditorRuntime;
}

interface Registry {
	readonly protocol: typeof PROTOCOL;
	readonly entries: RegistryEntry[];
}

/**
 * The registry of `doc`
 * @param doc - the document
 * @param create - whether to create it when there is none
 * @throws {Error} when the registry was made by a copy that speaks another protocol
 */
function registryOf(doc: Document, create: true): Registry;
function registryOf(doc: Document, create: false): Registry | null;
function registryOf(doc: Document, create: boolean): Registry | null {
	const found: unknown = Reflect.get(doc, REGISTRY_KEY);
	if (found === undefined) {
		if (!create) {
			return null;
		}
		const registry: Registry = { protocol: PROTOCOL, entries: [] };
		Object.defineProperty(doc, REGISTRY_KEY, { value: registry });
		return registry;
	}
	if (!isRegistry(found)) {
		throw new Error(
			'[BurgerEditor] Another copy of @burger-editor/runtime on this page uses an incompatible registry protocol',
		);
	}
	return found;
}

/**
 * @param value - what is under the registry key
 */
function isRegistry(value: unknown): value is Registry {
	return (
		typeof value === 'object' &&
		value !== null &&
		Reflect.get(value, 'protocol') === PROTOCOL &&
		Array.isArray(Reflect.get(value, 'entries'))
	);
}

/**
 * Whether two roots overlap: the same node, or one inside the other, in the same
 * tree. `Node.contains()` and `getRootNode()` stop at shadow boundaries, so the
 * document and a shadow root never overlap, and a detached root overlaps nothing
 * @param a - a root
 * @param b - another root
 */
function overlaps(a: Node, b: Node): boolean {
	return a.getRootNode() === b.getRootNode() && (a.contains(b) || b.contains(a));
}

/**
 * Records that `runtime` manages `root`. Nothing in the DOM changes before the check
 * passes.
 * @param root - the root to manage; connected
 * @param runtime - the handle to list in `getRuntimes()`
 * @returns the function that releases the root
 * @throws {Error} when another runtime manages an overlapping root, or the registry
 * speaks another protocol
 */
export function claim(
	root: Document | Element | ShadowRoot,
	runtime: BurgerEditorRuntime,
): () => void {
	const registry = registryOf(documentOf(root), true);
	if (registry.entries.some((entry) => overlaps(entry.root, root))) {
		throw new Error(
			'[BurgerEditor] Another runtime already manages this root, an ancestor or a descendant of it',
		);
	}
	const token = {};
	registry.entries.push({ root, token, runtime });
	return () => {
		const index = registry.entries.findIndex((entry) => entry.token === token);
		if (index !== -1) {
			registry.entries.splice(index, 1);
		}
	};
}

/**
 * Whether a runtime other than `runtime` manages `node`, an ancestor or a descendant
 * of it. `claim()` cannot see a root that was detached when it ran, so this catches
 * the root after it is attached again.
 * @param node - the node about to be set up
 * @param runtime - the runtime that sets it up
 * @throws {Error} when the registry speaks another protocol
 */
export function managedByAnother(node: Element, runtime: BurgerEditorRuntime): boolean {
	const registry = registryOf(documentOf(node), false);
	return (
		registry?.entries.some(
			(entry) => entry.runtime !== runtime && overlaps(entry.root, node),
		) ?? false
	);
}

/**
 * The handles of the runtimes running in `doc`, including those registered by
 * another bundle and those that manage a shadow root of `doc`
 * @param doc - the document
 */
export function runtimesOf(doc: Document): BurgerEditorRuntime[] {
	return registryOf(doc, false)?.entries.map((entry) => entry.runtime) ?? [];
}
