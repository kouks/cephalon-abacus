import type { Enemy } from '@abacus/data/schema/enemy';

import type { EnemyPartition } from '../modules';
import { ENEMY_PARTITIONS, wikiPage } from '../modules';

import type { EnemyAddition, EnemyOverride } from './importEnemies';
import { importEnemies } from './importEnemies';

/** The library file of each partition: `enemies/<file>.json`. */
const FILES: Readonly<Record<EnemyPartition, string>> = {
  grineer: 'grineer',
  corpus: 'corpus',
  infestation: 'infested',
  orokin: 'corrupted',
  sentient: 'sentient',
  stalker: 'stalker',
  narmer: 'narmer',
  themurmur: 'murmur',
  techrot: 'techrot',
  scaldra: 'scaldra',
  anarchs: 'anarchs',
  sumpdazannah: 'dazannah',
  fornaxdrowners: 'drowners',
  unaffiliated: 'unaffiliated',
};

export type EnemySources = {
  /** Each partition's raw Lua. */
  readonly partitions: Readonly<Record<EnemyPartition, string>>;
  /** The Enemy Body Parts page's raw wikitext. */
  readonly bodyParts: string;
  readonly overrides: readonly EnemyOverride[];
  readonly additions: readonly EnemyAddition[];
  readonly gameVersion: string;
};

/** A library file: the envelope every library file has (BIBLE §1). */
export type EnemyFile = {
  readonly schemaVersion: 1;
  readonly gameVersion: string;
  readonly source: string;
  readonly items: readonly Enemy[];
};

/** Why an enemy is in its file, or left out. */
export type EnemyOutcome = 'mapped' | 'overridden' | 'added' | 'notes';

/** The wiki entry an enemy comes from: an Eximus's is its base's. */
const entryOf = ({ name, flags }: Enemy) =>
  flags?.includes('eximus') === true ? name.replace(/ Eximus$/, '') : name;

/**
 * Whether an enemy goes in the library (ABA-163): one that maps in full, or whose notes a person has
 * answered with an override (an Eximus with its base's), and the library's own additions.
 */
const outcomeOf = (
  enemy: Enemy,
  notes: ReadonlySet<string>,
  sources: EnemySources,
): EnemyOutcome => {
  if (sources.additions.some(({ enemy: id }) => id === enemy.id)) return 'added';
  const base = enemy.id.replace(/-eximus$/, '');
  const overridden = sources.overrides.some(({ enemy: id }) => id === enemy.id || id === base);
  if (overridden) return 'overridden';
  return notes.has(entryOf(enemy)) ? 'notes' : 'mapped';
};

/** One partition's import: each enemy with its outcome, and how many the schema refused. */
export const judgedEnemies = (partition: EnemyPartition, sources: EnemySources) => {
  const { enemies, notes } = importEnemies({
    ...sources,
    sources: [sources.partitions[partition]],
  });
  const noted = new Set(notes.map(({ weapon }) => weapon));
  const failed = new Set(
    notes.filter(({ field }) => field.startsWith('schema.')).map(({ weapon }) => weapon),
  );
  return {
    each: enemies.map((enemy) => ({ enemy, outcome: outcomeOf(enemy, noted, sources) })),
    failed: failed.size,
  };
};

/** `library/enemies/<file>.json` for each partition, in the wiki's order, an Eximus after its base. */
export const enemyFiles = (sources: EnemySources): Readonly<Record<string, EnemyFile>> =>
  Object.fromEntries(
    ENEMY_PARTITIONS.map((partition) => [
      FILES[partition],
      {
        schemaVersion: 1,
        gameVersion: sources.gameVersion,
        source: `https://wiki.warframe.com/w/${wikiPage(`enemies/${partition}`)}`,
        items: judgedEnemies(partition, sources)
          .each.filter(({ outcome }) => outcome !== 'notes')
          .map(({ enemy }) => enemy),
      },
    ]),
  );
