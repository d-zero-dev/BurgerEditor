import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { packedInstallYarnrc, readAgeGate } from './packed-install-yarnrc.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (file) => readFileSync(path.join(root, file), 'utf8');

const MINUTES = {
	m: 1,
	minute: 1,
	minutes: 1,
	h: 60,
	hour: 60,
	hours: 60,
	d: 60 * 24,
	day: 60 * 24,
	days: 60 * 24,
	w: 60 * 24 * 7,
	week: 60 * 24 * 7,
	weeks: 60 * 24 * 7,
};

/**
 * A duration as Yarn (`3d`, or a bare number of minutes) or Renovate
 * (`3 days`) writes it, in minutes.
 * @param {string} duration
 * @returns {number}
 */
function toMinutes(duration) {
	const match = /^(\d+)\s*([a-z]*)$/.exec(duration.trim());
	if (!match) {
		throw new Error(`読めない期間です: ${duration}`);
	}
	const unit = match[2] === '' ? 1 : MINUTES[match[2]];
	if (unit === undefined) {
		throw new Error(`読めない単位です: ${duration}`);
	}
	return Number(match[1]) * unit;
}

describe('readAgeGate', () => {
	it.each([
		['npmMinimalAgeGate: 3d\n', '3d'],
		['enableScripts: false\nnpmMinimalAgeGate: 3d\nnodeLinker: pnp\n', '3d'],
		['npmMinimalAgeGate: "3d"\n', '3d'],
		["npmMinimalAgeGate: '5d' # wait\n", '5d'],
		['npmMinimalAgeGate: 3d\r\nenableScripts: false\r\n', '3d'],
		['npmMinimalAgeGate: 4320\n', '4320'],
		// YAML starts a comment only after whitespace
		['npmMinimalAgeGate: 3d#x\n', '3d#x'],
	])('reads %j as %j', (text, gate) => {
		expect(readAgeGate(text)).toBe(gate);
	});

	it.each([
		['an indented key', '  npmMinimalAgeGate: 3d\n'],
		['a commented-out key', '# npmMinimalAgeGate: 3d\n'],
		['an empty value', 'npmMinimalAgeGate:\n'],
		['mismatched quotes', 'npmMinimalAgeGate: "3d\'\n'],
	])('reads nothing from %s', (_, text) => {
		expect(readAgeGate(text)).toBeUndefined();
	});
});

describe('packedInstallYarnrc', () => {
	it('installs with node-modules, without immutable installs and without scripts, behind the gate of the monorepo', () => {
		expect(packedInstallYarnrc('enableScripts: false\nnpmMinimalAgeGate: 5d\n')).toBe(
			'nodeLinker: node-modules\nenableImmutableInstalls: false\nenableScripts: false\nnpmMinimalAgeGate: 5d\n',
		);
	});

	it('throws when the monorepo sets no npmMinimalAgeGate', () => {
		expect(() => packedInstallYarnrc('enableScripts: false\n')).toThrow(
			/npmMinimalAgeGate/,
		);
	});

	it('writes the .yarnrc.yml of the packed install check', () => {
		const script = read('scripts/verify-packed-install.mjs');
		expect(script).toContain(
			"packedInstallYarnrc(readFileSync(path.join(root, '.yarnrc.yml')",
		);
		expect(script).not.toMatch(/npmMinimalAgeGate:/);
	});
});

describe('the gate of the monorepo', () => {
	it('is set', () => {
		expect(readAgeGate(read('.yarnrc.yml'))).toBeDefined();
	});

	it('is no longer than the wait of Renovate', () => {
		// Renovate raises the lower bound of a published `^` range to a version
		// that has waited minimumReleaseAge. The packed install check resolves the
		// range behind this gate, so a longer gate quarantines every version of it
		const gate = readAgeGate(read('.yarnrc.yml'));
		const { minimumReleaseAge } = JSON.parse(read('.github/renovate.json'));
		expect(gate).toBeDefined();
		expect(toMinutes(gate ?? '')).toBeLessThanOrEqual(toMinutes(minimumReleaseAge));
	});
});
