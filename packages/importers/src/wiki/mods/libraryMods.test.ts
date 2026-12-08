import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { luaModule } from '../lua';
import type { LuaTable } from '../lua';
import { tablesIn } from '../read';

import { importMods, modOverridesFileSchema } from './importMods';

const root = path.resolve(import.meta.dirname, '../../../../..');
const read = (file: string) => readFileSync(path.join(root, file), 'utf8');

const library = readdirSync(path.join(root, 'packages/data/library/mods')).flatMap(
  (file) =>
    (JSON.parse(read(`packages/data/library/mods/${file}`)) as { items: Record<string, unknown>[] })
      .items,
);

describe('the wiki’s mods, imported (ABA-159)', () => {
  const overrides = modOverridesFileSchema.parse(
    JSON.parse(read('packages/importers/overrides/mods.json')),
  ).overrides;
  const imported = importMods({
    source: read('packages/importers/wiki/mods.lua'),
    gameVersion: '44.1.4.1',
    overrides,
  });

  it.each(library.map((mod) => [mod['id'], mod] as const))(
    'imports %s as the library has it, with its overrides',
    (id, mod) => {
      const found = imported.mods.find((each) => each.id === id);
      const notes = imported.notes.filter((note) => note.weapon === mod['name']);
      expect(found, JSON.stringify(notes)).toEqual(mod);
    },
  );

  it('maps every mod, or says why not', () => {
    const failed = new Set(
      imported.notes.filter(({ field }) => field.startsWith('schema.')).map(({ weapon }) => weapon),
    );
    const { Mods: entries = {} } = luaModule(read('packages/importers/wiki/mods.lua')) as LuaTable;
    const kept = tablesIn(entries).filter(([, mod]) => mod['_IgnoreEntry'] !== true);
    expect(imported.mods.length + failed.size).toBe(kept.length);
    expect(imported.mods.length).toBeGreaterThan(600);
  });

  it('has no override for a mod the wiki doesn’t have', () => {
    const ids = imported.mods.map(({ id }) => id);
    expect(overrides.filter(({ mod }) => !ids.includes(mod))).toEqual([]);
  });
});
