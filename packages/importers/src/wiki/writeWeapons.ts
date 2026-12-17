/**
 * `pnpm data:weapons --game-version <v>`: writes `library/weapons/` from the wiki's modules in
 * `packages/importers/wiki/` and the overrides (ABA-158), and says what it left out and why (ABA-289).
 * Only this writes those files.
 */
import { readFileSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';

import { format, resolveConfig } from 'prettier';

import { catalogOf } from './conditionOverload/catalog';
import { correctionsFileSchema } from './corrections';
import { evolutionPagesIn, evolutionsLeftOut } from './evolutions/evolutions';
import { WIKI_MODULES } from './modules';
import { overridesFileSchema } from './overrides';
import { weaponModules } from './weaponFiles';

const root = path.resolve(import.meta.dirname, '../../../..');
const read = (file: string) => readFile(path.join(root, file), 'utf8');

const { values } = parseArgs({
  options: { 'game-version': { type: 'string' } },
  allowPositionals: true,
});
const gameVersion = values['game-version'];
if (gameVersion === undefined) throw new Error('Say which game version: --game-version 44.1.4.1');

const overridesIn = async (file: string) =>
  overridesFileSchema.parse(JSON.parse(await read(`packages/importers/overrides/${file}`)))
    .overrides;

const damageTypes = JSON.parse(await read('packages/data/library/damageTypes.json')) as {
  readonly items: readonly { readonly id: string; readonly proc?: string }[];
};
const procs = new Map(
  damageTypes.items.flatMap(({ id, proc }) => (proc === undefined ? [] : [[id, proc] as const])),
);

const modules = Object.fromEntries(
  await Promise.all(
    WIKI_MODULES.map(async (name) => [name, await read(`packages/importers/wiki/${name}.lua`)]),
  ),
) as Record<(typeof WIKI_MODULES)[number], string>;

const evolutions = evolutionPagesIn((file) => readFileSync(path.join(root, file), 'utf8'));
const imported = weaponModules({
  modules,
  overrides: { guns: await overridesIn('weapons.json'), melee: await overridesIn('melee.json') },
  corrections: correctionsFileSchema.parse(
    JSON.parse(await read('packages/importers/overrides/wikiCorrections.json')),
  ).corrections,
  conditionOverload: catalogOf(await read('packages/importers/wiki/conditionOverload.wiki')),
  evolutions,
  procs,
  gameVersion,
});

for (const name of WIKI_MODULES) {
  const target = path.join(root, `packages/data/library/weapons/${name}.json`);
  const options = { ...(await resolveConfig(target)), filepath: target };
  const { file, leftOut } = imported[name];
  await writeFile(target, await format(JSON.stringify(file), options));
  console.log(`Wrote ${String(file.items.length)} weapons to weapons/${name}.json`);
  for (const line of leftOut) console.log(`  ${line}`);
}
console.log('Left out of the Incarnon evolutions:');
for (const line of evolutionsLeftOut(evolutions)) console.log(`  ${line}`);
