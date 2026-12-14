/**
 * `pnpm data:stances --game-version <v>`: writes `library/stances/stanceless.json` and
 * `stances.json` from the wiki's Module:Stances/data in `packages/importers/wiki/` and the
 * overrides (ABA-332, ABA-376), and says what it left out and why. Only this writes those files.
 */
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';

import { format, resolveConfig } from 'prettier';

import { leftOutLines } from '../leftOut';

import { stanceFiles, stanceOverridesFileSchema } from './importStances';

const root = path.resolve(import.meta.dirname, '../../../../..');
const read = (file: string) => readFile(path.join(root, file), 'utf8');

const { values } = parseArgs({
  options: { 'game-version': { type: 'string' } },
  allowPositionals: true,
});
const gameVersion = values['game-version'];
if (gameVersion === undefined) throw new Error('Say which game version: --game-version 44.1.4.1');

const { stanceless, named, notes } = stanceFiles({
  source: await read('packages/importers/wiki/stances.lua'),
  overrides: stanceOverridesFileSchema.parse(
    JSON.parse(await read('packages/importers/overrides/stances.json')),
  ).overrides,
  gameVersion,
});

const write = async (file: typeof named, name: string) => {
  const target = path.join(root, 'packages/data/library/stances', name);
  const options = { ...(await resolveConfig(target)), filepath: target };
  await writeFile(target, await format(JSON.stringify(file), options));
  console.log(`Wrote ${String(file.items.length)} stances to stances/${name}`);
};

await write(stanceless, 'stanceless.json');
await write(named, 'stances.json');
for (const line of leftOutLines([...stanceless.items, ...named.items], notes)) {
  console.log(`  ${line}`);
}
