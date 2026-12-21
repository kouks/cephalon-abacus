import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { luaModule } from '../lua';
import { ENEMY_PARTITIONS } from '../modules';
import { tablesIn } from '../read';

import type { EnemySources } from './enemyFiles';
import { enemyFiles, judgedEnemies } from './enemyFiles';
import { enemyOverridesFileSchema, importEnemies } from './importEnemies';

const root = path.resolve(import.meta.dirname, '../../../../..');
const read = (file: string) => readFileSync(path.join(root, file), 'utf8');

/** The version the library was written at, which its import must give again. */
const { gameVersion } = JSON.parse(read('packages/data/library/enemies/grineer.json')) as {
  gameVersion: string;
};

const library = readdirSync(path.join(root, 'packages/data/library/enemies')).flatMap(
  (file) =>
    (
      JSON.parse(read(`packages/data/library/enemies/${file}`)) as {
        items: Record<string, unknown>[];
      }
    ).items,
);

describe('the wiki’s enemies, imported (ABA-162)', () => {
  const { overrides, additions } = enemyOverridesFileSchema.parse(
    JSON.parse(read('packages/importers/overrides/enemies.json')),
  );
  const sources = ENEMY_PARTITIONS.map((name) =>
    read(`packages/importers/wiki/enemies/${name}.lua`),
  );
  const bodyParts = read('packages/importers/wiki/enemyBodyParts.wiki');
  const imported = importEnemies({
    sources,
    bodyParts,
    gameVersion,
    overrides,
    additions,
  });

  it.each(library.map((enemy) => [enemy['id'], enemy] as const))(
    'imports %s as the library has it, with its overrides',
    (id, enemy) => {
      const found = imported.enemies.find((each) => each.id === id);
      const notes = imported.notes.filter((note) => note.weapon === enemy['name']);
      expect(found, JSON.stringify(notes)).toEqual(enemy);
    },
  );

  it('maps every entry, or says why not', () => {
    const failed = new Set(
      imported.notes.filter(({ field }) => field.startsWith('schema.')).map(({ weapon }) => weapon),
    );
    const entries = sources
      .flatMap((source) => tablesIn(luaModule(source)))
      .filter(([key]) => !key.startsWith('['));
    const added = new Set(additions.map(({ enemy }) => enemy));
    const mapped = imported.enemies.filter(
      ({ id, flags }) => flags?.includes('eximus') !== true && !added.has(id),
    );
    expect(mapped.length + failed.size).toBe(entries.length);
    expect(mapped.length).toBeGreaterThan(800);
  });

  it('has no override for an enemy the wiki doesn’t have', () => {
    const ids = imported.enemies.map(({ id }) => id);
    expect(overrides.filter(({ enemy }) => !ids.includes(enemy))).toEqual([]);
    expect(additions.filter(({ enemy }) => !ids.includes(enemy))).toEqual([]);
  });
});

describe('the library’s enemy files (ABA-163)', () => {
  const { overrides, additions } = enemyOverridesFileSchema.parse(
    JSON.parse(read('packages/importers/overrides/enemies.json')),
  );
  const sources: EnemySources = {
    partitions: Object.fromEntries(
      ENEMY_PARTITIONS.map((name) => [name, read(`packages/importers/wiki/enemies/${name}.lua`)]),
    ) as EnemySources['partitions'],
    bodyParts: read('packages/importers/wiki/enemyBodyParts.wiki'),
    overrides,
    additions,
    gameVersion,
  };

  it('writes every file as the library has it, and no other', () => {
    const files = enemyFiles(sources);
    expect(
      Object.keys(files)
        .map((file) => `${file}.json`)
        .sort(),
    ).toEqual(readdirSync(path.join(root, 'packages/data/library/enemies')).sort());
    for (const [file, content] of Object.entries(files)) {
      expect(content).toEqual(JSON.parse(read(`packages/data/library/enemies/${file}.json`)));
    }
  });

  it.each([
    ['grineer', 'lancer', 'mapped'],
    ['grineer', 'drekar-lancer-eximus', 'mapped'],
    ['corpus', 'crewman', 'overridden'],
    ['sentient', 'symbilyst', 'overridden'],
    ['sentient', 'aerolyst', 'notes'],
    ['fornaxdrowners', 'drowner-soldato', 'mapped'],
    ['fornaxdrowners', 'drowner-soldato-eximus', 'added'],
    ['fornaxdrowners', 'jeldrin', 'notes'],
    ['sumpdazannah', 'salvaged-bolkor', 'notes'],
    ['unaffiliated', 'thrax-centurion-spectral', 'added'],
  ] as const)('judges, in %s, %s %s', (partition, id, outcome) => {
    const { each } = judgedEnemies(partition, sources);
    expect(each.find(({ enemy }) => enemy.id === id)?.outcome).toBe(outcome);
  });
});
