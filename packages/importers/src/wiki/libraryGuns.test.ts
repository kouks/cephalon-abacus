import { readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { WIKI_MODULES } from './modules';
import { importGuns } from './importGuns';
import { luaModule } from './lua';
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

const overrides = overridesFileSchema.parse(
  JSON.parse(read('packages/importers/overrides/weapons.json')),
).overrides;

const imported = importGuns({
  sources: WIKI_MODULES.map((name) => read(`packages/importers/wiki/${name}.lua`)),
  gameVersion: '44.1.4.1',
  procs,
  overrides,
});

/** The library's guns, without their Incarnon forms, which ABA-157 imports. */
const libraryGuns = ['primary', 'secondary'].flatMap((slot) =>
  itemsOf(`weapons/${slot}.json`).map((gun) =>
    Object.fromEntries(Object.entries(gun).filter(([key]) => key !== 'incarnon')),
  ),
);

describe('the wiki’s guns, imported (ABA-155)', () => {
  it.each(libraryGuns.map((gun) => [gun['id'], gun] as const))(
    'imports %s as the library has it, with its overrides',
    (id, gun) => {
      const found = imported.weapons.find((weapon) => weapon.id === id);
      const notes = imported.notes.filter(({ weapon }) => weapon === gun['name']);
      expect(found, JSON.stringify(notes)).toEqual(gun);
    },
  );

  it('maps every gun, or says why not', () => {
    const entries = WIKI_MODULES.flatMap((name) =>
      tablesIn(luaModule(read(`packages/importers/wiki/${name}.lua`))),
    );
    const failed = new Set(
      imported.notes.filter(({ field }) => field.startsWith('schema.')).map(({ weapon }) => weapon),
    );
    expect(imported.weapons.length + failed.size).toBe(entries.length);
    expect(imported.weapons.length).toBeGreaterThan(200);
  });

  it('has no override for a weapon or an attack the wiki doesn’t have', () => {
    const ids = imported.weapons.map(({ id }) => id);
    expect(overrides.filter(({ weapon }) => !ids.includes(weapon))).toEqual([]);
    expect(imported.notes.filter(({ field }) => field === 'override')).toEqual([]);
  });
});
