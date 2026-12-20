/**
 * `pnpm data:modules --game-version <v>`: writes `library/mods/` and `library/arcanes/` from the
 * wiki's modules in `packages/importers/wiki/` and the overrides (ABA-161), and says what it left
 * out and why: the modules a person keeps out, by reason (ABA-291). Only this writes those files.
 */
import { readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';

import { format, resolveConfig } from 'prettier';

import { modOverridesFileSchema } from './importMods';
import type { Folder, ModuleSources } from './moduleFiles';
import { judged, moduleFiles } from './moduleFiles';
import { augmentTargets } from './modTypes';

const root = path.resolve(import.meta.dirname, '../../../../..');
const read = (file: string) => readFile(path.join(root, file), 'utf8');

const { values } = parseArgs({
  options: { 'game-version': { type: 'string' } },
  allowPositionals: true,
});
const gameVersion = values['game-version'];
if (gameVersion === undefined) throw new Error('Say which game version: --game-version 44.1.4.1');

const FOLDERS: readonly Folder[] = ['mods', 'arcanes'];

const overridesOf = async (folder: Folder) =>
  modOverridesFileSchema.parse(
    JSON.parse(await read(`packages/importers/overrides/${folder}.json`)),
  );

const files = { mods: await overridesOf('mods'), arcanes: await overridesOf('arcanes') };

const sets = JSON.parse(await read('packages/data/library/sets/sets.json')) as {
  readonly items: readonly { readonly id: string }[];
};

type WeaponFile = { readonly items: Parameters<typeof augmentTargets>[0] };
const weaponFiles = await readdir(path.join(root, 'packages/data/library/weapons'));
const weapons = await Promise.all(
  weaponFiles.map(async (file) => {
    const content = await read(`packages/data/library/weapons/${file}`);
    return (JSON.parse(content) as WeaponFile).items;
  }),
);

const sources: ModuleSources = {
  modules: {
    mods: await read('packages/importers/wiki/mods.lua'),
    arcanes: await read('packages/importers/wiki/arcanes.lua'),
  },
  overrides: { mods: files.mods.overrides, arcanes: files.arcanes.overrides },
  leftOut: { mods: files.mods.leftOut, arcanes: files.arcanes.leftOut },
  corrections: { mods: files.mods.corrections, arcanes: files.arcanes.corrections },
  sets: new Set(sets.items.map(({ id }) => id)),
  weapons: augmentTargets(weapons.flat()),
  gameVersion,
};

const REASONS = {
  mapped: 'mapped in full',
  overridden: 'with overrides',
  reviewed: 'left out: reviewed, for the reasons below',
  notes: 'left out: notes with no override',
  pvp: 'left out: Conclave (PvP) only',
  noSet: 'left out: a set the library lacks',
  warframe: 'left out: a Warframe mod outside a set, not reviewed',
} as const;

for (const folder of FOLDERS) {
  for (const [file, content] of Object.entries(moduleFiles(folder, sources))) {
    const target = path.join(root, `packages/data/library/${folder}/${file}.json`);
    const options = { ...(await resolveConfig(target)), filepath: target };
    await writeFile(target, await format(JSON.stringify(content), options));
    console.log(`Wrote ${String(content.items.length)} to ${folder}/${file}.json`);
  }
  const { each, failed } = judged(folder, sources);
  console.log(`${folder}: left out: the schema refused ${String(failed)}`);
  for (const [outcome, reason] of Object.entries(REASONS)) {
    const count = each.filter((one) => one.outcome === outcome).length;
    console.log(`${folder}: ${reason} ${String(count)}`);
  }
  for (const { modules, reason } of files[folder].leftOut)
    console.log(`  ${reason} ${modules.join(', ')}`);
}
