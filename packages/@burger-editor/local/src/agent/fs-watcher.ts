import type { ResolverStateStore } from '../resolver-state-store.js';
import type { AgentHub } from './hub.js';

import fs from 'node:fs';
import path from 'node:path';

import { computeContentHash } from '@burger-editor/cli';

import { log } from '../helpers/debug.js';
import { normalizeLogicalPath } from '../helpers/normalize-logical-path.js';

import { isExternallyChanged } from './hash-check.js';

export interface FsWatcher extends Disposable {
	/** @deprecated Use a `using` declaration, or call `this[Symbol.dispose]()` directly. */
	dispose(): void;
}

export interface FsWatcherOptions {
	readonly hub: AgentHub;
	/**
	 * The store whose lock every write of `local` runs under. A change is judged
	 * under the same lock, so that a save is either not started or written and
	 * recorded — never halfway.
	 */
	readonly store: ResolverStateStore;
	readonly indexFileName: string;
}

/**
 * `fs.watch` callbacks are debounced per relative path by this much before
 * {@link handleChange} actually runs. A single logical write can otherwise
 * reach {@link handleChange} as more than one raw callback with real
 * elapsed time between them — not just the genuinely concurrent
 * (same-microtask-queue) double-fire `handleChange`'s own hash-recheck
 * already guards against — observed as an intermittent double `bump()`
 * (one edit reported as two revisions) specifically under GitHub Actions'
 * runners, never reproducible locally on macOS or in a local Linux/Docker
 * container. Collapsing repeated events for the same path into one
 * deferred call removes the raw-event-count dependency entirely, instead
 * of trying to widen the race window the recheck relies on.
 */
const FS_WATCH_DEBOUNCE_MS = 50;

/**
 * Watches `documentRoot` for changes made outside `local` (an IDE saving a
 * file directly, another process running in disk mode, `git checkout`, …)
 * and pushes an immediate `reload` to any tab with the affected page open,
 * instead of waiting for the next agent `invoke` to notice the drift
 * (`agent/route.ts`'s pre-flight staleness check already covers that path —
 * this is the proactive complement `editor_wait_for_event` needs to report a
 * `content-changed` event without the agent polling anything itself).
 *
 * **Own saves**: a change is judged under the lock `local` writes under, after
 * the write has recorded its hash. A write from another process (the CLI, or
 * the MCP server when it does not route through `local`) is an external change.
 *
 * **Replaced files**: a save replaces the page with another file, and the
 * recursive watcher goes on reporting changes to it, so the watcher is not
 * created again after a save.
 *
 * **Scope**: only meaningful when `virtualTree` is disabled, i.e. a page's
 * disk-relative path IS its logical path. Under `virtualTree`, a disk
 * filename (`<id>.html`) only maps back to a logical path through the live
 * `ResolverState` the `ResolverStateStore` (`resolver-state-store.ts`) owns —
 * this watcher takes that store's lock but does not map file names through its
 * state, since the existing per-`invoke` passive check already covers
 * virtualTree-enabled sites correctly. `commands/server.ts`'s `bootLocalServer` only calls
 * {@link createFsWatcher} when `virtualTree.enabled` is `false`.
 *
 * **Start-up window**: on macOS `fs.watch` returns before it is actually
 * watching. libuv starts the FSEvents stream on a separate thread, and the
 * stream only reports changes from its start onwards, so a change made in
 * the milliseconds right after this returns can be lost outright rather
 * than delivered late — most often for the first watcher in a process,
 * which also starts that thread
 * (https://github.com/libuv/libuv/blob/v1.x/src/unix/fsevents.c).
 * Deliberately not closed here: `agent/route.ts`'s pre-flight staleness
 * check still catches such a change on the next `invoke`, and confirming
 * the stream has started would mean writing a probe file into the user's
 * `documentRoot`.
 * @param documentRoot
 * @param options
 */
export function createFsWatcher(
	documentRoot: string,
	options: FsWatcherOptions,
): FsWatcher {
	const pendingByPath = new Map<string, NodeJS.Timeout>();
	let disposed = false;

	const watcher = fs.watch(documentRoot, { recursive: true }, (_eventType, filename) => {
		if (!filename) {
			return;
		}
		const relativePath = filename.toString();
		const normalizedPage = normalizeLogicalPath(
			'/' + relativePath.split(path.sep).join('/'),
			options.indexFileName,
		);

		const existingTimer = pendingByPath.get(relativePath);
		if (existingTimer) {
			clearTimeout(existingTimer);
		}
		pendingByPath.set(
			relativePath,
			setTimeout(() => {
				pendingByPath.delete(relativePath);
				options.store
					.withStateLock(async () => {
						if (!disposed) {
							await handleChange(options.hub, documentRoot, normalizedPage, relativePath);
						}
					})
					.catch((error) => {
						log('fs-watcher failed to process a change for %s: %o', relativePath, error);
					});
			}, FS_WATCH_DEBOUNCE_MS),
		);
	});

	/** Real teardown; `[Symbol.dispose]` and the deprecated `dispose()` both forward here — neither depends on `this`. */
	function dispose(): void {
		disposed = true;
		watcher.close();
		for (const timer of pendingByPath.values()) {
			clearTimeout(timer);
		}
		pendingByPath.clear();
	}

	return { [Symbol.dispose]: dispose, dispose };
}

/**
 * Test-only: exported so `fs-watcher.spec.ts` can drive two concurrent
 * invocations directly (`Promise.all`) to reproduce the double-`fs.watch`-
 * callback race Linux's inotify triggers for a single write, without
 * depending on the real (platform-dependent, non-deterministic in a test)
 * number of native events one write produces.
 * @param hub
 * @param documentRoot
 * @param normalizedPage
 * @param relativePath
 */
export async function __handleChangeForTest(
	hub: AgentHub,
	documentRoot: string,
	normalizedPage: string,
	relativePath: string,
): Promise<void> {
	return handleChange(hub, documentRoot, normalizedPage, relativePath);
}

/**
 * @param hub
 * @param documentRoot
 * @param normalizedPage
 * @param relativePath
 */
async function handleChange(
	hub: AgentHub,
	documentRoot: string,
	normalizedPage: string,
	relativePath: string,
): Promise<void> {
	// No entry (or a never-seeded one) means no agent tool has ever read or
	// written this page — there's no baseline to compare against, and
	// reacting to it would mean reloading tabs for files the agent hub has
	// never touched (arbitrary assets, dotfiles, …).
	if (!hub.revisions.get(normalizedPage)?.persistedHash) {
		return;
	}

	const filePath = path.join(documentRoot, relativePath);
	let currentHash: string;
	try {
		currentHash = await computeContentHash(filePath);
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
			return;
		}
		throw error;
	}

	// Read again AFTER the hash computation, with no `await` between here and
	// `bump()`: two calls for one write (Linux's inotify commonly delivers two
	// `fs.watch` callbacks for it) then cannot both see the old `persistedHash`
	// and report it twice. `createFsWatcher` also serializes them with its lock
	const entry = hub.revisions.get(normalizedPage);
	if (!entry || !isExternallyChanged(entry, currentHash)) {
		// Either unchanged, a race with another callback for the same write
		// (see above), or this IS local's own write — `local` records it under
		// the lock this runs under.
		return;
	}

	const bumped = hub.revisions.bump(normalizedPage, currentHash);
	hub.tabHub.reloadOthers(normalizedPage, null, bumped.revision, 'external-change');
	hub.events.append('content-changed', { page: normalizedPage });
}
