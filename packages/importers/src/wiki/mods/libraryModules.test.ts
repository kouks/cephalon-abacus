import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { isDeepStrictEqual } from 'node:util';

import { describe, expect, it } from 'vitest';

import { slotSchema } from '@abacus/data/schema/weaponClass';

import { luaModule } from '../lua';
import type { LuaTable } from '../lua';
import { slugOf, tablesIn } from '../read';

import { importArcanes, importMods, modOverridesFileSchema } from './importMods';
import type { ModuleFile, ModuleSources } from './moduleFiles';
import { judged, moduleFiles } from './moduleFiles';
import { augmentTargets } from './modTypes';

const root = path.resolve(import.meta.dirname, '../../../../..');
const read = (file: string) => readFileSync(path.join(root, file), 'utf8');

/** The version the library was written at, which its import must give again. */
const { gameVersion } = JSON.parse(read('packages/data/library/mods/rifle.json')) as {
  gameVersion: string;
};

const libraryOf = (folder: string) =>
  readdirSync(path.join(root, `packages/data/library/${folder}`)).flatMap(
    (file) =>
      (
        JSON.parse(read(`packages/data/library/${folder}/${file}`)) as {
          items: Record<string, unknown>[];
        }
      ).items,
  );

/** The library's weapons, which augments fit (ABA-522). */
const weapons = augmentTargets(
  libraryOf('weapons').map(({ id, name, slot, family }) => ({
    id: String(id),
    name: String(name),
    slot: slotSchema.parse(slot),
    ...(typeof family === 'string' ? { family } : {}),
  })),
);

const SETS = [
  { title: 'mods (ABA-159)', folder: 'mods', key: 'Mods', importer: importMods, least: 600 },
  {
    title: 'arcanes (ABA-160)',
    folder: 'arcanes',
    key: 'Arcanes',
    importer: importArcanes,
    least: 30,
  },
] as const;

describe.each(SETS)('the wiki’s $title, imported', ({ folder, key, importer, least }) => {
  const file = modOverridesFileSchema.parse(
    JSON.parse(read(`packages/importers/overrides/${folder}.json`)),
  );
  const { overrides, corrections } = file;
  const reviewed = file.leftOut.flatMap(({ modules }) => modules);
  const source = read(`packages/importers/wiki/${folder}.lua`);
  const imported = importer({ source, gameVersion, overrides, corrections, augments: weapons });

  it.each(libraryOf(folder).map((module) => [module['id'], module] as const))(
    'imports %s as the library has it, with its overrides',
    (id, module) => {
      const found = imported.modules.find((each) => each.id === id);
      const notes = imported.notes.filter((note) => note.weapon === module['name']);
      expect(found, JSON.stringify(notes)).toEqual(module);
    },
  );

  it('keeps a correction only while the wiki’s own data maps to another module, or to none (ABA-491, ABA-524)', () => {
    const modulesOf = (given: typeof corrections) =>
      new Map(
        importer({ source, gameVersion: '1', overrides: [], corrections: given }).modules.map(
          (module) => [module.name, module],
        ),
      );
    const [wiki, corrected] = [modulesOf([]), modulesOf(corrections)];
    const stale = corrections.filter(({ entry }) =>
      isDeepStrictEqual(wiki.get(entry), corrected.get(entry)),
    );
    expect(stale.map(({ entry }) => entry)).toEqual([]);
  });

  it('maps every entry, or says why not', () => {
    const failed = new Set(
      imported.notes.filter(({ field }) => field.startsWith('schema.')).map(({ weapon }) => weapon),
    );
    const { [key]: entries = {} } = luaModule(source) as LuaTable;
    const kept = tablesIn(entries).filter(([, entry]) => entry['_IgnoreEntry'] !== true);
    expect(imported.modules.length + failed.size).toBe(kept.length);
    expect(imported.modules.length).toBeGreaterThan(least);
  });

  it('keeps a module out for its reason only while it has notes the wiki gives it, or is a Warframe’s (ABA-291)', () => {
    const noted = imported.notes.map(({ weapon }) => slugOf(weapon));
    const ofWarframes = imported.modules.filter(({ compat }) => compat.slots.includes('warframe'));
    const outside = new Set([...noted, ...ofWarframes.map(({ id }) => id)]);
    expect(reviewed.filter((id) => !outside.has(id))).toEqual([]);
  });

  it('keeps a module out for one reason, and never one an override brings in (ABA-533)', () => {
    const brought = new Set(overrides.map(({ module }) => module));
    expect(reviewed.filter((id, index) => reviewed.indexOf(id) !== index)).toEqual([]);
    expect(reviewed.filter((id) => brought.has(id))).toEqual([]);
  });

  it('has no override for an entry the wiki doesn’t have', () => {
    const ids = imported.modules.map(({ id }) => id);
    expect(overrides.filter(({ module }) => !ids.includes(module))).toEqual([]);
  });
});

describe('the library’s mod and arcane files (ABA-161)', () => {
  const sets = JSON.parse(read('packages/data/library/sets/sets.json')) as {
    items: { id: string }[];
  };
  const overridesOf = (folder: string) =>
    modOverridesFileSchema.parse(JSON.parse(read(`packages/importers/overrides/${folder}.json`)));
  const mods = overridesOf('mods');
  const arcanes = overridesOf('arcanes');
  const sources: ModuleSources = {
    modules: {
      mods: read('packages/importers/wiki/mods.lua'),
      arcanes: read('packages/importers/wiki/arcanes.lua'),
    },
    overrides: { mods: mods.overrides, arcanes: arcanes.overrides },
    leftOut: { mods: mods.leftOut, arcanes: arcanes.leftOut },
    corrections: { mods: mods.corrections, arcanes: arcanes.corrections },
    sets: new Set(sets.items.map(({ id }) => id)),
    weapons,
    gameVersion,
  };

  it.each(['mods', 'arcanes'] as const)('writes %s as the library has them', (folder) => {
    for (const [file, content] of Object.entries(moduleFiles(folder, sources))) {
      const kept = JSON.parse(read(`packages/data/library/${folder}/${file}.json`)) as ModuleFile;
      expect(content).toEqual(kept);
    }
  });

  it.each([
    ['blind-shot', 'pvp'],
    ['tactical-reload', 'mapped'],
    ['augur-message', 'mapped'],
    ['vitality', 'reviewed'],
    ['finishing-touch', 'reviewed'],
    ['tether-grenades', 'notes'],
    ['vigilante-pursuit', 'mapped'],
    ['primary-acuity', 'overridden'],
  ])('judges %s %s', (id, outcome) => {
    expect(judged('mods', sources).each.find(({ module }) => module.id === id)?.outcome).toBe(
      outcome,
    );
  });

  it('has no Warframe mod outside a set that nobody has read (ABA-533)', () => {
    const { each } = judged('mods', sources);
    const unread = each.filter(({ outcome }) => outcome === 'warframe');
    expect(unread.map(({ module }) => module.id)).toEqual([]);
  });

  it('leaves out a piece of a set the library lacks', () => {
    const noAugur = { ...sources, sets: new Set([...sources.sets].filter((id) => id !== 'augur')) };
    const outcome = (id: string) =>
      judged('mods', noAugur).each.find(({ module }) => module.id === id)?.outcome;
    expect(outcome('augur-message')).toBe('noSet');
    expect(outcome('motus-setup')).toBe('notes');
  });
});
