import type { Library } from '@abacus/data/load/library';
import type { Scenario } from '@abacus/data/schema/scenario';
import type { EnemyStats, Result, SimulationResult } from '@abacus/engine';

import type { AttackWords } from '@/format/attackWords';
import { assumedRows } from '@/engine/assumptions';
import { wordsOf } from '@/format/names';
import { formatDamage, formatShare, formatStat } from '@/format/numbers';
import { isLeftOut } from '@/format/warnings';

/** What a headline metric shows: its value, and how it may have come out over many runs. */
export type Metric = {
  readonly label: string;
  /** Absent: not known yet. */
  readonly value?: number;
  readonly unit: 'damage' | 'seconds';
  readonly spread?: { readonly p10: number; readonly p90: number };
  readonly note?: string;
};

const ttkOf = (fight: SimulationResult | undefined): Metric => {
  const label = 'Time to kill';
  if (fight === undefined) return { label, unit: 'seconds', note: 'Not fought yet' };
  const { spread, timeToKill } = fight;
  if (spread === undefined) {
    return timeToKill === undefined
      ? { label, unit: 'seconds', note: `Lives ${formatStat(fight.lasted)} s` }
      : { label, unit: 'seconds', value: timeToKill };
  }
  const { median, p10, p90 } = spread.timeToKill;
  const note = `${formatShare(spread.killed)} kill`;
  if (median === undefined) return { label, unit: 'seconds', note };
  return {
    label,
    unit: 'seconds',
    value: median,
    note,
    ...(p10 !== undefined && p90 !== undefined && { spread: { p10, p90 } }),
  };
};

/** The build's headline: burst, sustained, DoT, per shot, and the fight's time to kill. */
export const metricsOf = (
  result: Result,
  {
    fight,
    isFightOutOfDate = false,
    words,
  }: {
    readonly fight?: SimulationResult | undefined;
    readonly isFightOutOfDate?: boolean | undefined;
    /** "Per shot", or a melee weapon's "Per swing" (ABA-384). */
    readonly words: AttackWords;
  },
): readonly Metric[] => [
  { label: 'Burst DPS', value: result.burstDps, unit: 'damage' },
  { label: 'Sustained', value: result.sustainedDps, unit: 'damage' },
  { label: 'DoT DPS', value: result.dot.sustainedDps, unit: 'damage' },
  { label: `Per ${words.shot}`, value: result.perShot, unit: 'damage' },
  // A Monte Carlo fight of an older build shows nothing of it until Run fights this one (ABA-321).
  isFightOutOfDate
    ? { label: 'Time to kill', unit: 'seconds', note: 'Waits for Run' }
    : ttkOf(fight),
];

/** What the build and its fight rest on that no test has settled (ABA-287). */
export const assumedIn = (result: Result, fight?: SimulationResult) =>
  assumedRows([...result.assumed, ...(fight?.assumed ?? [])]);

/** How many warnings a result has, apart from what it leaves out, and open assumptions it read. */
export const noticeCounts = (result: Result, fight?: SimulationResult) => {
  const leftOut = result.warnings.filter(isLeftOut).length;
  const assumed = assumedIn(result, fight).filter((row) => row.isOpen).length;
  return { warnings: result.warnings.length - leftOut, leftOut, assumed };
};

const capitalised = (text: string) => `${text[0]?.toUpperCase() ?? ''}${text.slice(1)}`;

/** Its name, after the faction it counts as where that isn't its own: "Grineer Clem" (ABA-318). */
const enemyName = ({ id, faction }: Scenario['enemy'], library: Library) => {
  const data = library.enemies.get(id);
  const name = data?.name ?? wordsOf(id);
  if (faction === undefined || faction === data?.faction) return name;
  return `${library.factions.get(faction)?.name ?? wordsOf(faction)} ${name}`;
};

/** The target in words: "Lancer · level 165 · Steel Path". */
export const targetWords = ({ enemy }: Scenario, library: Library) =>
  [
    enemyName(enemy, library),
    `level ${formatStat(enemy.level)}`,
    ...(enemy.steelPath ? ['Steel Path'] : []),
  ].join(' · ');

/** What is on the enemy as the fight starts, in words: "Virus 10", "Shields broken". */
export const enemyStateWords = (
  { statuses = {}, broken = [] }: Scenario['enemy'],
  statusName: (id: string) => string,
): readonly string[] => [
  ...Object.entries(statuses).map(([id, stacks]) => `${statusName(id)} ${formatStat(stacks)}`),
  ...broken.map((layer) => `${capitalised(layer)} broken`),
];

const STAT_NAMES = [
  ['health', 'Health'],
  ['shield', 'Shields'],
  ['armor', 'Armor'],
  ['overguard', 'Overguard'],
] as const;

export type EnemyStat = {
  readonly label: string;
  readonly value: string;
  /** Its effective health: what the rest come to. */
  readonly isEffective?: true;
};

/**
 * The enemy's stats at its level, as the engine gives them, but those it has none of, and its
 * effective health: Health 1,234, Armor 200, EHP 1,701.
 */
export const enemyStatsOf = (
  enemy: EnemyStats | undefined,
  effectiveHealth?: number,
): readonly EnemyStat[] => [
  ...STAT_NAMES.filter(([id]) => (enemy?.[id].value ?? 0) > 0).map(([id, label]) => ({
    label,
    value: formatDamage(enemy?.[id].value ?? 0),
  })),
  ...(effectiveHealth === undefined
    ? []
    : [{ label: 'EHP', value: formatDamage(effectiveHealth), isEffective: true as const }]),
];
