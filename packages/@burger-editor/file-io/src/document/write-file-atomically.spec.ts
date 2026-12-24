import type { FileHandle } from 'node:fs/promises';

import fs from 'node:fs/promises';
import path from 'node:path';

import { mkdtempDisposable } from '@d-zero/shared/mkdtemp-disposable';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';

import { disposableSpy } from '../__tests__/disposables.js';

import { writeFileAtomically } from './write-file-atomically.js';

let tmp: ({ path: string } & AsyncDisposable) | undefined;
let dir: string;

beforeEach(async () => {
	tmp = await mkdtempDisposable('bge-atomic-');
	dir = await fs.realpath(tmp.path);
});

afterEach(async () => {
	await tmp?.[Symbol.asyncDispose]();
	tmp = undefined;
});

/**
 * @param code
 */
function fsError(code: string): NodeJS.ErrnoException {
	return Object.assign(new Error(code), { code });
}

/**
 * The content a reader that opened `filePath` before `write` still sees — the
 * old one when the file was replaced, the new one when it was overwritten.
 * @param filePath
 * @param write
 */
async function seenByEarlierReader(
	filePath: string,
	write: () => Promise<void>,
): Promise<string> {
	await using handle = await fs.open(filePath, 'r');
	await write();
	return handle.readFile('utf8');
}

/**
 * Lets a test watch or fail what is done with the temporary file: `change`
 * gets its handle as soon as it is opened.
 * @param change
 */
function onTemporaryFile(change: (handle: FileHandle) => void): Disposable {
	const open = fs.open;
	const spy = disposableSpy(fs, 'open');
	spy.mockImplementationOnce(async (file: string, flags: string, mode: number) => {
		const handle = await open(file, flags, mode);
		change(handle);
		return handle;
	});
	return spy;
}

describe('writeFileAtomically', () => {
	test('creates a missing file, and its directories', async () => {
		const filePath = path.join(dir, 'sub', 'page.html');

		await writeFileAtomically(filePath, '<p>new</p>');

		await expect(fs.readFile(filePath, 'utf8')).resolves.toBe('<p>new</p>');
	});

	test('replaces the file instead of overwriting it, so a reader never sees a part of it', async () => {
		const filePath = path.join(dir, 'page.html');
		await fs.writeFile(filePath, '<p>old</p>', 'utf8');

		const seen = await seenByEarlierReader(filePath, () =>
			writeFileAtomically(filePath, '<p>new</p>'),
		);

		expect(seen).toBe('<p>old</p>');
		await expect(fs.readFile(filePath, 'utf8')).resolves.toBe('<p>new</p>');
		await expect(fs.readdir(dir)).resolves.toEqual(['page.html']);
	});

	test('keeps the permission bits of the file', async () => {
		const filePath = path.join(dir, 'page.html');
		await fs.writeFile(filePath, '<p>old</p>', 'utf8');
		await fs.chmod(filePath, 0o640);

		await writeFileAtomically(filePath, '<p>new</p>');

		const stat = await fs.stat(filePath);
		expect(stat.mode & 0o777).toBe(0o640);
	});

	test('lets nobody else read the content before the permissions of the file apply', async () => {
		const filePath = path.join(dir, 'page.html');
		await fs.writeFile(filePath, '<p>old</p>', 'utf8');
		await fs.chmod(filePath, 0o600);
		let modeWhileUnset: number | undefined;
		using _ = onTemporaryFile((handle) => {
			const chmod = handle.chmod.bind(handle);
			handle.chmod = async (mode) => {
				const stat = await handle.stat();
				modeWhileUnset = stat.mode & 0o777;
				await chmod(mode);
			};
		});

		await writeFileAtomically(filePath, '<p>new</p>');

		expect(modeWhileUnset).toBe(0o600);
	});

	test('gives a new file the permissions any new file gets', async () => {
		const reference = path.join(dir, 'reference.html');
		await fs.writeFile(reference, '', 'utf8');
		const filePath = path.join(dir, 'page.html');

		await writeFileAtomically(filePath, '<p>new</p>');

		const { mode } = await fs.stat(filePath);
		const expected = await fs.stat(reference);
		expect(mode).toBe(expected.mode);
	});

	test.each(['EINVAL', 'ENOTSUP', 'ENOSYS'])(
		'overwrites when the permissions cannot be set (%s)',
		async (code) => {
			const filePath = path.join(dir, 'page.html');
			await fs.writeFile(filePath, '<p>old</p>', 'utf8');
			using _ = onTemporaryFile((handle) => {
				handle.chmod = () => Promise.reject(fsError(code));
			});
			using rename = disposableSpy(fs, 'rename');

			await writeFileAtomically(filePath, '<p>new</p>');

			expect(rename).not.toHaveBeenCalled();
			await expect(fs.readFile(filePath, 'utf8')).resolves.toBe('<p>new</p>');
			await expect(fs.readdir(dir)).resolves.toEqual(['page.html']);
		},
	);

	test('keeps a symbolic link and replaces the file it points to', async () => {
		await fs.mkdir(path.join(dir, 'real'));
		const target = path.join(dir, 'real', 'page.html');
		const link = path.join(dir, 'link.html');
		await fs.writeFile(target, '<p>old</p>', 'utf8');
		await fs.symlink(target, link);

		const seen = await seenByEarlierReader(target, () =>
			writeFileAtomically(link, '<p>new</p>'),
		);

		expect(seen).toBe('<p>old</p>');
		await expect(fs.readlink(link)).resolves.toBe(target);
		await expect(fs.readFile(target, 'utf8')).resolves.toBe('<p>new</p>');
	});

	test('creates the target of a symbolic link that points nowhere', async () => {
		const target = path.join(dir, 'page.html');
		const link = path.join(dir, 'link.html');
		await fs.symlink(target, link);

		await writeFileAtomically(link, '<p>new</p>');

		await expect(fs.readlink(link)).resolves.toBe(target);
		await expect(fs.readFile(target, 'utf8')).resolves.toBe('<p>new</p>');
	});

	test('overwrites a file with hard links, so every name keeps showing the same content', async () => {
		const filePath = path.join(dir, 'page.html');
		const other = path.join(dir, 'other.html');
		await fs.writeFile(filePath, '<p>old</p>', 'utf8');
		await fs.link(filePath, other);

		await writeFileAtomically(filePath, '<p>new</p>');

		await expect(fs.readFile(other, 'utf8')).resolves.toBe('<p>new</p>');
	});

	test('replaces a file whose name leaves no room for a longer temporary name', async () => {
		const filePath = path.join(dir, `${'あ'.repeat(80)}.html`);
		await fs.writeFile(filePath, '<p>old</p>', 'utf8');

		const seen = await seenByEarlierReader(filePath, () =>
			writeFileAtomically(filePath, '<p>new</p>'),
		);

		expect(seen).toBe('<p>old</p>');
		await expect(fs.readFile(filePath, 'utf8')).resolves.toBe('<p>new</p>');
	});

	test('does not replace a file that cannot be written to', async () => {
		const filePath = path.join(dir, 'page.html');
		await fs.writeFile(filePath, '<p>old</p>', 'utf8');
		// `access` rather than a chmod: root (as in the CI container) may write
		// any file, so a permission bit alone would not refuse it
		using access = disposableSpy(fs, 'access');
		access.mockRejectedValue(fsError('EACCES'));
		using rename = disposableSpy(fs, 'rename');

		await writeFileAtomically(filePath, '<p>new</p>');

		expect(rename).not.toHaveBeenCalled();
		// Written in place, which is where the file system refuses it, if it does
		await expect(fs.readFile(filePath, 'utf8')).resolves.toBe('<p>new</p>');
	});

	test.each(['EPERM', 'EACCES', 'EROFS', 'ENAMETOOLONG'])(
		'overwrites when no temporary file can be created (%s)',
		async (code) => {
			const filePath = path.join(dir, 'page.html');
			await fs.writeFile(filePath, '<p>old</p>', 'utf8');
			using open = disposableSpy(fs, 'open');
			open.mockRejectedValueOnce(fsError(code));

			await writeFileAtomically(filePath, '<p>new</p>');

			await expect(fs.readFile(filePath, 'utf8')).resolves.toBe('<p>new</p>');
		},
	);

	test.each(['EPERM', 'EACCES', 'EBUSY', 'EXDEV'])(
		'overwrites when the file cannot be replaced (%s)',
		async (code) => {
			const filePath = path.join(dir, 'page.html');
			await fs.writeFile(filePath, '<p>old</p>', 'utf8');
			using rename = disposableSpy(fs, 'rename');
			rename.mockRejectedValueOnce(fsError(code));

			await writeFileAtomically(filePath, '<p>new</p>');

			await expect(fs.readFile(filePath, 'utf8')).resolves.toBe('<p>new</p>');
			await expect(fs.readdir(dir)).resolves.toEqual(['page.html']);
		},
	);

	test('overwrites even when the temporary file cannot be removed either', async () => {
		const filePath = path.join(dir, 'page.html');
		await fs.writeFile(filePath, '<p>old</p>', 'utf8');
		using rename = disposableSpy(fs, 'rename');
		rename.mockRejectedValueOnce(fsError('EACCES'));
		using rm = disposableSpy(fs, 'rm');
		rm.mockRejectedValueOnce(fsError('EACCES'));
		using warning = disposableSpy(process, 'emitWarning');
		warning.mockImplementation(() => {});

		await writeFileAtomically(filePath, '<p>new</p>');

		await expect(fs.readFile(filePath, 'utf8')).resolves.toBe('<p>new</p>');
		expect(warning).toHaveBeenCalledWith(expect.stringContaining('.tmp'));
	});

	/** Makes the file about to be written look owned by somebody else. */
	function ownedBySomebodyElse(): Disposable {
		const stat = fs.stat;
		const spy = disposableSpy(fs, 'stat');
		spy.mockImplementationOnce(async (file: string) => {
			const result = await stat(file);
			result.uid += 1;
			return result;
		});
		return spy;
	}

	test('gives the replacement the owner of the file, before its permissions', async () => {
		const filePath = path.join(dir, 'page.html');
		await fs.writeFile(filePath, '<p>old</p>', 'utf8');
		const calls: string[] = [];
		using _stat = ownedBySomebodyElse();
		using _open = onTemporaryFile((handle) => {
			const chmod = handle.chmod.bind(handle);
			handle.chown = () => {
				calls.push('chown');
				return Promise.resolve();
			};
			handle.chmod = async (mode) => {
				calls.push('chmod');
				await chmod(mode);
			};
		});

		await writeFileAtomically(filePath, '<p>new</p>');

		expect(calls).toEqual(['chown', 'chmod']);
	});

	test('overwrites when the owner of the file cannot be kept', async () => {
		const filePath = path.join(dir, 'page.html');
		await fs.writeFile(filePath, '<p>old</p>', 'utf8');
		using _stat = ownedBySomebodyElse();
		using _open = onTemporaryFile((handle) => {
			handle.chown = () => Promise.reject(fsError('EPERM'));
		});
		using rename = disposableSpy(fs, 'rename');

		await writeFileAtomically(filePath, '<p>new</p>');

		expect(rename).not.toHaveBeenCalled();
		await expect(fs.readFile(filePath, 'utf8')).resolves.toBe('<p>new</p>');
		await expect(fs.readdir(dir)).resolves.toEqual(['page.html']);
	});

	test('leaves the file as it was, and no temporary file, when the disk is full', async () => {
		const filePath = path.join(dir, 'page.html');
		await fs.writeFile(filePath, '<p>old</p>', 'utf8');
		const writeFile = fs.writeFile;
		using write = disposableSpy(fs, 'writeFile');
		write.mockImplementationOnce(async (file: FileHandle, content: string) => {
			await writeFile(file, content.slice(0, 3));
			throw fsError('ENOSPC');
		});

		await expect(writeFileAtomically(filePath, '<p>new</p>')).rejects.toThrow('ENOSPC');

		await expect(fs.readFile(filePath, 'utf8')).resolves.toBe('<p>old</p>');
		await expect(fs.readdir(dir)).resolves.toEqual(['page.html']);
	});

	test('rejects a path that is a directory', async () => {
		await expect(writeFileAtomically(dir, '<p>new</p>')).rejects.toThrow('EISDIR');
	});

	test('rejects symbolic links that point to each other', async () => {
		const first = path.join(dir, 'first.html');
		const second = path.join(dir, 'second.html');
		await fs.symlink(second, first);
		await fs.symlink(first, second);

		await expect(writeFileAtomically(first, '<p>new</p>')).rejects.toThrow('ELOOP');
	});
});
