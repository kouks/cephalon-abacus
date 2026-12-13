/**
 * `pnpm data:rivens --game-version <v>`: writes `library/rivens.json` from the wiki's Riven Mods
 * page, saved in `packages/importers/wiki/` at its pinned revision (`RIVEN_REVISION`, ABA-342),
 * and prints each row it couldn't place.
 */
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';

import { format, resolveConfig } from 'prettier';

import { rivensFile } from './importRivens';

const root = path.resolve(import.meta.dirname, '../../../../..');

const { values } = parseArgs({
  options: { 'game-version': { type: 'string' } },
  allowPositionals: true,
});
const gameVersion = values['game-version'];
if (gameVersion === undefined) throw new Error('Say which game version: --game-version 44.1.4.1');

const source = await readFile(path.join(root, 'packages/importers/wiki/rivenMods.wiki'), 'utf8');
const { file, notes } = rivensFile({ source, gameVersion });

const target = path.join(root, 'packages/data/library/rivens.json');
const options = { ...(await resolveConfig(target)), filepath: target };
await writeFile(target, await format(JSON.stringify(file), options));
console.log(`Wrote ${String(file.items.length)} riven stats to rivens.json`);
for (const note of notes) console.log(`  ${note}`);
