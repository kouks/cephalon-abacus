/**
 * `pnpm data:enemies --game-version <v>`: writes `library/enemies/` from the wiki's enemy data in
 * `packages/importers/wiki/` and the overrides (ABA-163), and says what it left out and why. Only
 * this writes those files.
 */
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';

import { format, resolveConfig } from 'prettier';

import { ENEMY_PARTITIONS } from '../modules';

import type { EnemySources } from './enemyFiles';
import { enemyFiles, judgedEnemies } from './enemyFiles';
import { enemyOverridesFileSchema } from './importEnemies';

const root = path.resolve(import.meta.dirname, '../../../../..');
const read = (file: string) => readFile(path.join(root, file), 'utf8');
const folder = path.join(root, 'packages/data/library/enemies');

const { values } = parseArgs({
  options: { 'game-version': { type: 'string' } },
  allowPositionals: true,
});
const gameVersion = values['game-version'];
if (gameVersion === undefined) throw new Error('Say which game version: --game-version 44.1.4.1');

const { overrides, additions } = enemyOverridesFileSchema.parse(
  JSON.parse(await read('packages/importers/overrides/enemies.json')),
);
const partitions = Object.fromEntries(
  await Promise.all(
    ENEMY_PARTITIONS.map(async (name) => [
      name,
      await read(`packages/importers/wiki/enemies/${name}.lua`),
    ]),
  ),
) as EnemySources['partitions'];
const sources: EnemySources = {
  partitions,
  bodyParts: await read('packages/importers/wiki/enemyBodyParts.wiki'),
  overrides,
  additions,
  gameVersion,
};

const files = enemyFiles(sources);
// A partition's file name may change: none is left behind.
await rm(folder, { recursive: true, force: true });
await mkdir(folder);
for (const [file, content] of Object.entries(files)) {
  const target = path.join(folder, `${file}.json`);
  const options = { ...(await resolveConfig(target)), filepath: target };
  await writeFile(target, await format(JSON.stringify(content), options));
  console.log(`Wrote ${String(content.items.length)} to enemies/${file}.json`);
}

const judged = ENEMY_PARTITIONS.map((partition) => judgedEnemies(partition, sources));
const count = (outcome: string) =>
  judged.flatMap(({ each }) => each).filter((one) => one.outcome === outcome).length;
console.log(`mapped in full ${String(count('mapped'))}`);
console.log(`with overrides ${String(count('overridden'))}`);
console.log(`the library's own ${String(count('added'))}`);
console.log(`left out: notes with no override ${String(count('notes'))}`);
console.log(
  `left out: the schema refused ${String(judged.reduce((sum, { failed }) => sum + failed, 0))}`,
);
