/**
 * Why replace the file instead of overwriting it: `fs.writeFile` empties the
 * file as it opens it, so anything reading in between (the `local` server's
 * file watcher, another process, a build) sees an empty or partial page, and a
 * crash or a full disk leaves it that way. A lock cannot cover readers in other
 * processes.
 *
 * Why fall back to overwriting: replacing some files would change what they are
 * (hard links, an owner or permissions this process cannot set on another
 * file), and some cannot be replaced at all (a directory that does not allow new
 * files, a file another program holds open on Windows). Saving them still has
 * to work.
 */
import type { FileHandle } from 'node:fs/promises';

import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

/**
 * Errors of `rename` or of creating the temporary file that mean the file can
 * still be overwritten in place.
 */
const CANNOT_REPLACE = new Set([
	'EACCES',
	'EPERM',
	'EBUSY',
	'EXDEV',
	'EROFS',
	'ENAMETOOLONG',
]);

/**
 * How much of the file name goes into the temporary name: a full one can be as
 * long as the file system allows, leaving no room for the rest.
 */
const TEMPORARY_NAME_PREFIX_LENGTH = 32;

/**
 * Write `content` as the whole of `filePath`. A temporary file is written next
 * to the target and renamed over it, so that a reader sees either the old
 * content or the new, never a part of it. Missing directories are created.
 *
 * The permission bits and the owner of the file are kept, and a symbolic link
 * stays a link (its target is replaced). Extended attributes and access control
 * lists are not kept, as with any editor that replaces the file; on Linux, the
 * owning group of a file that had a POSIX ACL gets the permissions of the ACL's
 * mask. A process killed while writing can leave the temporary file
 * (`.<name>.<random>.tmp`) behind.
 *
 * The file is written in place instead, as `fs.writeFile` does, when it cannot
 * be replaced: it has more than one hard link, its owner or permissions cannot
 * be kept, it is not a regular file, it is a symbolic link that points nowhere,
 * or the replacement is refused (`EACCES`, `EPERM`, `EBUSY`, `EXDEV`, `EROFS`,
 * `ENAMETOOLONG`). A file that may not be written to is not replaced either, so
 * writing it fails as it would with `fs.writeFile`. None of these writes hide a
 * partial content from readers.
 * @param filePath
 * @param content
 * @throws {Error} When the content cannot be written (a full disk, a path that
 * is a directory, a file that may not be written to)
 * @example
 * ```ts
 * await writeFileAtomically('/srv/site/about.html', '<h1>About</h1>');
 * ```
 */
export async function writeFileAtomically(
	filePath: string,
	content: string,
): Promise<void> {
	await fs.mkdir(path.dirname(filePath), { recursive: true });
	if (!(await replaceFile(filePath, content))) {
		await fs.writeFile(filePath, content, 'utf8');
	}
}

/**
 * @param filePath
 * @param content
 * @returns `false` when the file has to be written in place instead
 */
async function replaceFile(filePath: string, content: string): Promise<boolean> {
	const existing = await resolveExisting(filePath);
	if (existing === 'keep-in-place') {
		return false;
	}
	const target = existing?.path ?? filePath;
	const temporary = path.join(
		path.dirname(target),
		`.${path.basename(target).slice(0, TEMPORARY_NAME_PREFIX_LENGTH)}.${crypto.randomUUID()}.tmp`,
	);
	let handle: FileHandle;
	try {
		handle = await fs.open(
			temporary,
			// `wx`: never write through a file somebody else put there
			'wx',
			// Nobody else may read the content before the permissions of the file
			// it replaces are set. A new file gets the default ones
			existing ? 0o600 : 0o666,
		);
	} catch (error) {
		// Nothing to clean up: there is no temporary file
		return refused(error);
	}
	try {
		try {
			await fs.writeFile(handle, content, 'utf8');
			// Through the handle, not the name, which somebody else who can write to
			// the directory could point at another file meanwhile
			if (existing && !(await takeOver(handle, existing))) {
				return false;
			}
		} finally {
			await handle.close();
		}
		await fs.rename(temporary, target);
		return true;
	} catch (error) {
		return refused(error);
	} finally {
		// Gone already after a successful rename. A failure here must not replace
		// the result: the write can still go through in place
		await fs.rm(temporary, { force: true }).catch((error: unknown) => {
			process.emitWarning(
				`Could not remove the temporary file ${temporary}: ${String(error)}`,
			);
		});
	}
}

/**
 * @param error - Of creating the temporary file, writing it, or renaming it
 * @returns `false`, when the file can still be written in place
 * @throws {unknown} `error` itself otherwise
 */
function refused(error: unknown): false {
	if (CANNOT_REPLACE.has((error as NodeJS.ErrnoException).code ?? '')) {
		return false;
	}
	throw error;
}

/**
 * Give the temporary file the owner and permissions of the file it is to replace.
 * @param temporary
 * @param existing
 * @param existing.uid
 * @param existing.gid
 * @param existing.mode
 * @returns `false` when they cannot be set. Whatever the error (file systems
 * and user namespaces report different ones), writing in place keeps them
 */
async function takeOver(
	temporary: FileHandle,
	existing: { readonly uid: number; readonly gid: number; readonly mode: number },
): Promise<boolean> {
	const created = await temporary.stat();
	try {
		// Before `chmod`: changing the owner clears some permission bits
		if (created.uid !== existing.uid || created.gid !== existing.gid) {
			await temporary.chown(existing.uid, existing.gid);
		}
		await temporary.chmod(existing.mode & 0o7777);
		return true;
	} catch {
		return false;
	}
}

/**
 * The file a write to `filePath` would change.
 * @param filePath
 * @returns `null` when there is none yet, `keep-in-place` when it must not be replaced
 */
async function resolveExisting(filePath: string) {
	let target: string;
	try {
		target = await fs.realpath(filePath);
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
			throw error;
		}
		// A link that points nowhere stays a link: writing through it creates its target
		const isLink = await fs.lstat(filePath).then(
			(stat) => stat.isSymbolicLink(),
			() => false,
		);
		return isLink ? 'keep-in-place' : null;
	}
	const stat = await fs.stat(target);
	// A rename would separate the names of a hard-linked file, and would replace a
	// file that may not be written to, where writing to it fails
	const writable = await fs.access(target, fs.constants.W_OK).then(
		() => true,
		() => false,
	);
	if (!stat.isFile() || stat.nlink > 1 || !writable) {
		return 'keep-in-place';
	}
	return { path: target, uid: stat.uid, gid: stat.gid, mode: stat.mode };
}
