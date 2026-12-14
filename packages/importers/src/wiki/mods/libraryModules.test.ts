import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { luaModule } from '../lua';
import type { LuaTable } from '../lua';
import { slugOf, tablesIn } from '../read';

import { importArcanes, importMods, modOverridesFileSchema } from './importMods';
import type { ModuleFile, ModuleSources } from './moduleFiles';
import { judged, moduleFiles } from './moduleFiles';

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
  const file = modOverridesFileSchema.parse(
    JSON.parse(read(`packages/importers/overrides/${folder}.json`)),
  );
  const { overrides } = file;
  const source = read(`packages/importers/wiki/${folder}.lua`);
  const imported = importer({ source, gameVersion: '44.1.4.1', overrides });

  it.each(libraryOf(folder).map((module) => [module['id'], module] as const))(
    'imports %s as the library has it, with its overrides',
    (id, module) => {
      const found = imported.modules.find((each) => each.id === id);
      const notes = imported.notes.filter((note) => note.weapon === module['name']);
      // Each at the version it was checked against: Update 45's came in early (ABA-411).
      const atOwn = found && { ...found, gameVersion: module['gameVersion'] };
      expect(atOwn, JSON.stringify(notes)).toEqual(module);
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

  it('keeps a module out for its reason only while it has notes the wiki gives it (ABA-291)', () => {
    const noted = new Set(imported.notes.map(({ weapon }) => slugOf(weapon)));
    expect(file.leftOut.filter(({ module }) => !noted.has(module))).toEqual([]);
  });

  it('has no override for an entry the wiki doesn’t have', () => {
    const ids = imported.modules.map(({ id }) => id);
    expect(overrides.filter(({ module }) => !ids.includes(module))).toEqual([]);
  });
});

/** Each module at the version the library checked it against: Update 45's came in early (ABA-411). */
const atOwnVersions = (written: ModuleFile, kept: ModuleFile): ModuleFile => {
  const own = new Map(kept.items.map(({ id, gameVersion }) => [id, gameVersion]));
  const items = written.items.map((item) => ({
    ...item,
    gameVersion: own.get(item.id) ?? item.gameVersion,
  }));
  return { ...written, items };
};

describe('the library’s mod and arcane files (ABA-161)', () => {
  const sets = JSON.parse(read('packages/data/library/sets/sets.json')) as {
    items: { id: string }[];
  };
  const sources: ModuleSources = {
    modules: {
      mods: read('packages/importers/wiki/mods.lua'),
      arcanes: read('packages/importers/wiki/arcanes.lua'),
    },
    overrides: {
      mods: modOverridesFileSchema.parse(JSON.parse(read('packages/importers/overrides/mods.json')))
        .overrides,
      arcanes: modOverridesFileSchema.parse(
        JSON.parse(read('packages/importers/overrides/arcanes.json')),
      ).overrides,
    },
    sets: new Set(sets.items.map(({ id }) => id)),
    gameVersion: '44.1.4.1',
  };

  it.each(['mods', 'arcanes'] as const)('writes %s as the library has them', (folder) => {
    for (const [file, content] of Object.entries(moduleFiles(folder, sources))) {
      const kept = JSON.parse(read(`packages/data/library/${folder}/${file}.json`)) as ModuleFile;
      expect(atOwnVersions(content, kept)).toEqual(kept);
    }
  });

  it.each([
    ['blind-shot', 'pvp'],
    ['tactical-reload', 'mapped'],
    ['augur-message', 'noSet'],
    ['vitality', 'warframe'],
    ['vigilante-pursuit', 'mapped'],
    ['primary-acuity', 'overridden'],
  ])('judges %s %s', (id, outcome) => {
    expect(judged('mods', sources).each.find(({ module }) => module.id === id)?.outcome).toBe(
      outcome,
    );
  });
});
