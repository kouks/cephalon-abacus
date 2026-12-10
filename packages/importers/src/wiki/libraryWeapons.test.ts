import { readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { correctionsFileSchema } from './corrections';
import { GUN_MODULES, WIKI_MODULES } from './modules';
import { gunOf } from './gun';
import { importGuns } from './importGuns';
import { luaModule } from './lua';
import { meleeOf } from './melee';
import { overridesFileSchema } from './overrides';
import { tablesIn } from './read';
import { weaponFiles } from './weaponFiles';

const root = path.resolve(import.meta.dirname, '../../../..');
const read = (file: string) => readFileSync(path.join(root, file), 'utf8');
const itemsOf = (file: string): readonly Record<string, unknown>[] =>
  (JSON.parse(read(`packages/data/library/${file}`)) as { items: Record<string, unknown>[] }).items;

/** The status each damage type procs, from the library's damageTypes.json. */
const procs = new Map(
  itemsOf('damageTypes.json').flatMap(({ id, proc }) =>
    typeof proc === 'string' ? [[String(id), proc] as const] : [],
  ),
);

const { corrections } = correctionsFileSchema.parse(
  JSON.parse(read('packages/importers/overrides/wikiCorrections.json')),
);

const overridesIn = (file: string) =>
  overridesFileSchema.parse(JSON.parse(read(`packages/importers/overrides/${file}`))).overrides;

/** The library's weapons of some slots. */
const libraryOf = (slots: readonly string[]) =>
  slots.flatMap((slot) => itemsOf(`weapons/${slot}.json`));

const SETS = [
  {
    title: 'guns (ABA-155)',
    modules: GUN_MODULES,
    slots: ['primary', 'secondary'],
    file: 'weapons.json',
    mapOf: gunOf,
    least: 200,
  },
  {
    title: 'melee weapons (ABA-156)',
    modules: ['melee'],
    slots: ['melee'],
    file: 'melee.json',
    mapOf: meleeOf,
    least: 200,
  },
] as const;

describe.each(SETS)('the wiki’s $title, imported', ({ modules, slots, file, mapOf, least }) => {
  const overrides = overridesIn(file);
  const imported = importGuns({
    sources: modules.map((name) => read(`packages/importers/wiki/${name}.lua`)),
    gameVersion: '44.1.4.1',
    procs,
    overrides,
    corrections,
    mapOf,
  });

  it.each(libraryOf(slots).map((weapon) => [weapon['id'], weapon] as const))(
    'imports %s as the library has it, with its overrides',
    (id, weapon) => {
      const found = imported.weapons.find((each) => each.id === id);
      const notes = imported.notes.filter((note) => note.weapon === weapon['name']);
      expect(found, JSON.stringify(notes)).toEqual(weapon);
    },
  );

  it('maps every weapon, or says why not', () => {
    const entries = modules.flatMap((name) =>
      tablesIn(luaModule(read(`packages/importers/wiki/${name}.lua`))),
    );
    const failed = new Set(
      imported.notes.filter(({ field }) => field.startsWith('schema.')).map(({ weapon }) => weapon),
    );
    expect(imported.weapons.length + failed.size).toBe(entries.length);
    expect(imported.weapons.length).toBeGreaterThan(least);
  });

  it('has no override for a weapon or an attack the wiki doesn’t have', () => {
    const ids = imported.weapons.map(({ id }) => id);
    expect(overrides.filter(({ weapon }) => !ids.includes(weapon))).toEqual([]);
    expect(imported.notes.filter(({ field }) => field === 'override')).toEqual([]);
  });
});

describe('the library’s weapon files (ABA-158)', () => {
  it('are what data:weapons writes: every weapon mapped in full, and the seed weapons', () => {
    const files = weaponFiles({
      modules: Object.fromEntries(
        WIKI_MODULES.map((name) => [name, read(`packages/importers/wiki/${name}.lua`)]),
      ) as Record<(typeof WIKI_MODULES)[number], string>,
      overrides: { guns: overridesIn('weapons.json'), melee: overridesIn('melee.json') },
      corrections,
      procs,
      gameVersion: '44.1.4.1',
    });
    for (const name of WIKI_MODULES) {
      expect(files[name]).toEqual(JSON.parse(read(`packages/data/library/weapons/${name}.json`)));
    }
  });
});
