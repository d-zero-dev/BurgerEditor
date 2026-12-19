type Listener = (...args: unknown[]) => void;

/**
 * Remembers the listeners a signal already has, so a spec can find the one a
 * command installed afterwards and call it directly. Calling it through
 * `process.emit()` would also reach the listeners the test runner holds.
 * @param signal - The signal whose listeners are tracked
 * @returns `findNew()` returns the listener added since this call, if any
 * @example
 * ```ts
 * const sigterm = trackSignalListeners('SIGTERM');
 * await bootLocalServer(config, root);
 * sigterm.findNew()?.('SIGTERM');
 * ```
 */
export function trackSignalListeners(signal: NodeJS.Signals): {
	findNew: () => Listener | undefined;
} {
	const before = new Set(process.listeners(signal));
	return {
		findNew: () =>
			process.listeners(signal).find((listener) => !before.has(listener)) as
				Listener | undefined,
	};
}
