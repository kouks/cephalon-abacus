/**
 * `pnpm data:update --game-version <v>` (ABA-47): writes the library's weapons, mods, arcanes,
 * enemies and combos without a stance from the wiki's saved data and the overrides, validates the
 * library, and writes `CHANGELOG/<v>.md` with what changed and the golden fixtures it touches. See
 * docs/data-updates.md.
 */
import { execFileSync } from 'node:child_process';
import { globSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';

import { format, resolveConfig } from 'prettier';

import { readLibrary } from '../readLibrary.ts';

import { changelogOf } from './changelog.ts';
import { libraryDiff } from './libraryDiff.ts';

const ROOT = path.resolve(import.meta.dirname, '../../..');
const WRITERS = ['data:weapons', 'data:modules', 'data:enemies', 'data:stances', 'data:rivens'];

const { values } = parseArgs({ options: { 'game-version': { type: 'string' } } });
const version = values['game-version'];
if (version === undefined) throw new Error('Say which game version: --game-version 44.1.4.1');

const run = (...args: string[]) => {
  execFileSync('pnpm', args, { cwd: ROOT, stdio: 'inherit' });
};

const before = readLibrary();
for (const writer of WRITERS) run(writer, '--game-version', version);
// It throws where the library isn't valid, and writes no changelog.
run('data:validate');

const golden = path.join(ROOT, 'tests/golden');
const fixtures = globSync('*.json', { cwd: golden }).map((file) => ({
  name: file.replace(/\.json$/, ''),
  text: readFileSync(path.join(golden, file), 'utf8'),
}));
const from = [
  ...new Set(before.map(({ text }) => (JSON.parse(text) as { gameVersion: string }).gameVersion)),
].sort();

const target = path.join(ROOT, `packages/data/CHANGELOG/${version}.md`);
const text = changelogOf({ version, from, diff: libraryDiff(before, readLibrary()), fixtures });
mkdirSync(path.dirname(target), { recursive: true });
writeFileSync(target, await format(text, { ...(await resolveConfig(target)), filepath: target }));
console.log(`Wrote ${path.relative(ROOT, target)}`);
