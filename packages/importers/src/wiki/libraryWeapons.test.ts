import { readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { GUN_MODULES } from './modules';
import { gunOf } from './gun';
import { importGuns } from './importGuns';
import { luaModule } from './lua';
import { meleeOf } from './melee';
import { overridesFileSchema } from './overrides';
import { tablesIn } from './read';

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

const overridesIn = (file: string) =>
  overridesFileSchema.parse(JSON.parse(read(`packages/importers/overrides/${file}`))).overrides;

/** The library's weapons of some slots, without their Incarnon forms, which ABA-157 imports. */
const libraryOf = (slots: readonly string[]) =>
  slots.flatMap((slot) =>
    itemsOf(`weapons/${slot}.json`).map((weapon) =>
      Object.fromEntries(Object.entries(weapon).filter(([key]) => key !== 'incarnon')),
    ),
  );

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
