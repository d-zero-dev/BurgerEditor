import type { Mock, MockInstance } from 'vitest';

import childProcess from 'node:child_process';
import { EventEmitter } from 'node:events';
import fs from 'node:fs/promises';
import { syncBuiltinESMExports } from 'node:module';
import path from 'node:path';
import { stripVTControlCharacters } from 'node:util';

import { clearConfigCache } from '@burger-editor/file-io';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { disposableSpy } from '../__tests__/disposables.js';
import { makeTmpRoots, type TmpRoots } from '../__tests__/fixtures.js';
import { trackSignalListeners } from '../__tests__/signal-listeners.js';

import { runServerCommand } from './server.js';

// The real `open` is deliberately not mocked here: a spec that mocks it cannot
// notice a major update changing its default export or how it launches the
// browser. Only the process `open` would launch is faked, so such a change
// fails this spec without a browser ever opening.

/**
 * Stand-in for the launcher process `open` spawns. `open` waits for `spawn` on
 * every platform and, on Windows, also for `close` before it resolves, so a
 * successful launch emits both on the next tick.
 * @param outcome - `launched` reports a successful launch; `failed` reports a
 *   spawn error (the launcher binary is missing, for example)
 */
function createFakeLauncher(
	outcome: 'launched' | 'failed',
): EventEmitter & { unref: Mock } {
	// eslint-disable-next-line unicorn/prefer-event-target -- `open` calls `once()` on the child process, which only an EventEmitter has
	const launcher = Object.assign(new EventEmitter(), { unref: vi.fn() });
	setImmediate(() => {
		if (outcome === 'failed') {
			launcher.emit('error', new Error('launcher not found'));
			return;
		}
		launcher.emit('spawn');
		launcher.emit('close', 0);
	});
	return launcher;
}

/**
 * The text a launcher argument stands for. On Windows `open` hands the target
 * to PowerShell inside a Base64 (UTF-16LE) command, so a plain-text argument
 * and an encoded one both have to be readable. Only that Windows form needs the
 * decoding; the branch is not reached on the Linux CI, so it has its own test
 * below.
 * @param argument - One element of the arguments `open` passed to `spawn`
 */
function readLauncherArgument(argument: unknown): string {
	if (typeof argument !== 'string') {
		return '';
	}
	const decoded = Buffer.from(argument, 'base64').toString('utf16le');
	return `${argument}\n${decoded}`;
}

describe('readLauncherArgument', () => {
	test('returns a plain-text argument as is', () => {
		expect(readLauncherArgument('http://127.0.0.1:1234')).toContain(
			'http://127.0.0.1:1234',
		);
	});

	test('decodes a Base64 (UTF-16LE) PowerShell command', () => {
		const command = Buffer.from("Start 'http://127.0.0.1:1234'", 'utf16le').toString(
			'base64',
		);
		expect(readLauncherArgument(command)).toContain('http://127.0.0.1:1234');
	});

	test('reads a non-string argument as empty', () => {
		expect(readLauncherArgument(42)).toBe('');
	});
});

describe('runServerCommand — opens the browser through the real `open`', () => {
	let roots: TmpRoots | undefined;
	let configPath: string;
	let spawnSpy: (MockInstance & Disposable) | undefined;
	let stdoutSpy: (MockInstance & Disposable) | undefined;
	let exitSpy: (MockInstance & Disposable) | undefined;
	let sigterm: ReturnType<typeof trackSignalListeners>;
	let launchers: Array<{ unref: Mock }>;

	/**
	 * @param outcome - What the faked launcher reports
	 */
	function fakeLauncherWith(outcome: 'launched' | 'failed') {
		spawnSpy = disposableSpy(childProcess, 'spawn');
		launchers = [];
		spawnSpy.mockImplementation((() => {
			const launcher = createFakeLauncher(outcome);
			launchers.push(launcher);
			return launcher;
		}) as never);
		// `open` 11 calls `childProcess.spawn` through its default import, which
		// the spy already replaces. Mirroring the spy into the named ESM exports
		// keeps it effective if a later version imports `spawn` by name.
		syncBuiltinESMExports();
	}

	beforeEach(async () => {
		clearConfigCache();
		vi.stubEnv('DEV_MODE', 'false');
		roots = await makeTmpRoots('bge-run-server-open-');
		configPath = path.join(roots.path, 'burgereditor.config.mjs');
		await fs.writeFile(
			configPath,
			`export default { documentRoot: ${JSON.stringify(roots.documentRoot)}, host: '127.0.0.1', port: 0, open: true };\n`,
			'utf8',
		);

		// Backstop for a launch that bypasses the faked `spawn`: with no
		// directory on PATH, a launcher resolved by name (`open`, `xdg-open`)
		// fails to start. It does not stop a launcher given by absolute path
		// (the `xdg-open` bundled with `open`, PowerShell on Windows); only the
		// faked `spawn` guards those.
		const emptyBin = await fs.mkdtemp(path.join(roots.path, 'empty-bin-'));
		vi.stubEnv('PATH', emptyBin);

		stdoutSpy = disposableSpy(process.stdout, 'write');
		stdoutSpy.mockImplementation((() => true) as never);
		exitSpy = disposableSpy(process, 'exit');
		exitSpy.mockImplementation((() => {}) as never);
		sigterm = trackSignalListeners('SIGTERM');
	});

	afterEach(async () => {
		// The spies are restored in `finally` so a teardown that times out cannot
		// leave `process.exit` / `process.stdout.write` mocked for later specs.
		try {
			// `runServerCommand` returns no handle; the SIGTERM listener it installed
			// is the only way to tear the server down.
			const shutdown = sigterm.findNew();
			if (shutdown) {
				shutdown('SIGTERM');
				// Exit code 0 only when every resource was disposed cleanly.
				await vi.waitFor(() => expect(exitSpy).toHaveBeenCalledWith(0), {
					timeout: 5000,
				});
			}
		} finally {
			stdoutSpy?.[Symbol.dispose]();
			exitSpy?.[Symbol.dispose]();
			spawnSpy?.[Symbol.dispose]();
			syncBuiltinESMExports();
			vi.unstubAllEnvs();
			clearConfigCache();
			await roots?.[Symbol.asyncDispose]();
		}
	});

	test('launches the browser launcher once with the server URL', async () => {
		fakeLauncherWith('launched');

		await runServerCommand({ configPath });

		const banner = stripVTControlCharacters(
			stdoutSpy!.mock.calls.map((args) => String(args[0])).join(''),
		);
		const url = /Location: (http:\/\/127\.0\.0\.1:\d+)/.exec(banner)?.[1];
		expect(url, 'the banner must print the server URL on a Location line').toBeDefined();

		// Exactly one: the only child process the command starts is the one
		// `open` uses to launch the browser.
		expect(spawnSpy).toHaveBeenCalledTimes(1);
		const [, args, options] = spawnSpy!.mock.calls[0] as [
			string,
			unknown[],
			Record<string, unknown>,
		];
		expect(args.map((argument) => readLauncherArgument(argument)).join('\n')).toContain(
			url,
		);

		// The command must not wait for the browser to exit: the launcher is
		// detached from the CLI's stdio (or, on macOS, not waited for at all) and
		// released with `unref()`, so a long-lived browser cannot keep the CLI
		// from returning. Which options achieve that differs per platform.
		const launcherOptions: Record<string, unknown> = {
			darwin: {},
			linux: { stdio: 'ignore', detached: true },
			win32: { stdio: 'ignore' },
		};
		expect(options).toMatchObject(
			launcherOptions[process.platform] ?? { stdio: 'ignore' },
		);
		expect(launchers).toHaveLength(1);
		expect(launchers[0]!.unref).toHaveBeenCalledTimes(1);
	});

	test('rejects when the launcher fails to start', async () => {
		fakeLauncherWith('failed');

		await expect(runServerCommand({ configPath })).rejects.toThrow('launcher not found');
	});
});
