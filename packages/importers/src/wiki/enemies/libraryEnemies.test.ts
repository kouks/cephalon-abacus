import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { luaModule } from '../lua';
import { ENEMY_PARTITIONS } from '../modules';
import { tablesIn } from '../read';

import { enemyOverridesFileSchema, importEnemies } from './importEnemies';

const root = path.resolve(import.meta.dirname, '../../../../..');
const read = (file: string) => readFileSync(path.join(root, file), 'utf8');

const library = readdirSync(path.join(root, 'packages/data/library/enemies')).flatMap(
  (file) =>
    (
      JSON.parse(read(`packages/data/library/enemies/${file}`)) as {
        items: Record<string, unknown>[];
      }
    ).items,
);

/** Enemies of the library's own, which the wiki's data doesn't list: ABA-163 derives them. */
const DERIVED = new Set([
  'drekar-lancer-eximus',
  'charger-eximus',
  'thrax-centurion-spectral',
  'thrax-legatus-spectral',
]);

describe('the wiki’s enemies, imported (ABA-162)', () => {
  const overrides = enemyOverridesFileSchema.parse(
    JSON.parse(read('packages/importers/overrides/enemies.json')),
  ).overrides;
  const sources = ENEMY_PARTITIONS.map((name) =>
    read(`packages/importers/wiki/enemies/${name}.lua`),
  );
  const bodyParts = read('packages/importers/wiki/enemyBodyParts.wiki');
  const imported = importEnemies({ sources, bodyParts, gameVersion: '44.1.4.1', overrides });

  it.each(
    library
      .filter(({ id }) => !DERIVED.has(String(id)))
      .map((enemy) => [enemy['id'], enemy] as const),
  )('imports %s as the library has it, with its overrides', (id, enemy) => {
    const found = imported.enemies.find((each) => each.id === id);
    const notes = imported.notes.filter((note) => note.weapon === enemy['name']);
    expect(found, JSON.stringify(notes)).toEqual(enemy);
  });

  it('maps every entry, or says why not', () => {
    const failed = new Set(
      imported.notes.filter(({ field }) => field.startsWith('schema.')).map(({ weapon }) => weapon),
    );
    const entries = sources.flatMap((source) => tablesIn(luaModule(source)));
    expect(imported.enemies.length + failed.size).toBe(entries.length);
    expect(imported.enemies.length).toBeGreaterThan(800);
  });

  it('has no override for an enemy the wiki doesn’t have', () => {
    const ids = imported.enemies.map(({ id }) => id);
    expect(overrides.filter(({ enemy }) => !ids.includes(enemy))).toEqual([]);
  });
});
