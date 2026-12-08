import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { luaModule } from '../lua';
import type { LuaTable } from '../lua';
import { tablesIn } from '../read';

import { importArcanes, importMods, modOverridesFileSchema } from './importMods';

const root = path.resolve(import.meta.dirname, '../../../../..');
const read = (file: string) => readFileSync(path.join(root, file), 'utf8');

const libraryOf = (folder: string) =>
  readdirSync(path.join(root, `packages/data/library/${folder}`)).flatMap(
    (file) =>
      (
        JSON.parse(read(`packages/data/library/${folder}/${file}`)) as {
          items: Record<string, unknown>[];
        }
      ).items,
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
  const overrides = modOverridesFileSchema.parse(
    JSON.parse(read(`packages/importers/overrides/${folder}.json`)),
  ).overrides;
  const source = read(`packages/importers/wiki/${folder}.lua`);
  const imported = importer({ source, gameVersion: '44.1.4.1', overrides });

  it.each(libraryOf(folder).map((module) => [module['id'], module] as const))(
    'imports %s as the library has it, with its overrides',
    (id, module) => {
      const found = imported.modules.find((each) => each.id === id);
      const notes = imported.notes.filter((note) => note.weapon === module['name']);
      expect(found, JSON.stringify(notes)).toEqual(module);
    },
  );

  it('maps every entry, or says why not', () => {
    const failed = new Set(
      imported.notes.filter(({ field }) => field.startsWith('schema.')).map(({ weapon }) => weapon),
    );
    const { [key]: entries = {} } = luaModule(source) as LuaTable;
    const kept = tablesIn(entries).filter(([, entry]) => entry['_IgnoreEntry'] !== true);
    expect(imported.modules.length + failed.size).toBe(kept.length);
    expect(imported.modules.length).toBeGreaterThan(least);
  });

  it('has no override for an entry the wiki doesn’t have', () => {
    const ids = imported.modules.map(({ id }) => id);
    expect(overrides.filter(({ module }) => !ids.includes(module))).toEqual([]);
  });
});
