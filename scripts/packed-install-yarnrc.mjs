/**
 * Reads the `npmMinimalAgeGate` of a `.yarnrc.yml`. Only a key at the start of
 * a line counts, so a commented-out or indented key is not read, and a `#` is a
 * comment only after whitespace, as in YAML.
 * @param {string} text
 * @returns {string | undefined} The value without its quotes, such as `3d`.
 * @example
 * readAgeGate('npmMinimalAgeGate: 3d\n'); // '3d'
 */
export function readAgeGate(text) {
	return /^npmMinimalAgeGate:[ \t]*(["']?)([^\s"']+)\1(?:[ \t]+(?:#[^\r\n]*)?)?\r?$/m.exec(
		text,
	)?.[2];
}

/**
 * The `.yarnrc.yml` of the empty project that `verify-packed-install.mjs`
 * installs the packed tarballs into.
 *
 * The published packages take their external dependencies as `^` ranges, so
 * this project, which has no lockfile, resolves each of them to the newest
 * version in its range. It takes the `npmMinimalAgeGate` of the monorepo so a
 * version published a moment ago is not picked up by the check. The value is
 * read, not written here: Renovate raises the lower bound of a range once the
 * version has waited the monorepo's gate, and the packed tarballs themselves
 * pass no gate, so a longer gate here quarantines every version of that range
 * and fails the install.
 *
 * The project uses the node-modules linker of the monorepo, so the check can
 * look into `node_modules` for what was installed; it may write its first
 * lockfile under the immutable default of CI, and it runs no dependency
 * scripts.
 * @param {string} rootYarnrc The text of the monorepo's `.yarnrc.yml`.
 * @returns {string}
 * @throws {Error} When the monorepo's `.yarnrc.yml` sets no `npmMinimalAgeGate`.
 * @example
 * packedInstallYarnrc('npmMinimalAgeGate: 3d\n');
 * // 'nodeLinker: node-modules\n...\nnpmMinimalAgeGate: 3d\n'
 */
export function packedInstallYarnrc(rootYarnrc) {
	const gate = readAgeGate(rootYarnrc);
	if (gate === undefined) {
		throw new Error(
			'.yarnrc.yml に npmMinimalAgeGate がありません。packed install の検査は同じ値を使います',
		);
	}
	return [
		'nodeLinker: node-modules',
		'enableImmutableInstalls: false',
		'enableScripts: false',
		`npmMinimalAgeGate: ${gate}`,
		'',
	].join('\n');
}
