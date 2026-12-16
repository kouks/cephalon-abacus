import type { Effect } from '@/schema/effect';
import type { Module, Polarity } from '@/schema/module';
import { moduleSchema } from '@/schema/module';
import type { Slot, WeaponClass } from '@/schema/weaponClass';

import { rivenIdOf } from './rivenId';
import { lineOf, RIVEN_LABELS } from './rivenLines';
import type { RivenStat, RivenStatId, Shown } from './rivenStats';
import { RIVEN_STATS } from './rivenStats';

const SOURCE = 'https://wiki.warframe.com/w/Riven_Mods';

/**
 * A riven's stats, a spliced trait among them: splicing takes two and adds one (the wiki's Riven
 * Mods page).
 */
const MOST_STATS = 4;

/** A riven's max rank: each stat grows by a ninth of its max a rank (the wiki's Riven Mods page). */
export const MAX_RANK = 8;

/** A riven's drain at rank 0: one more a rank, 18 at max (Pavel, 13 Dec 2026). */
const DRAIN = 10;

/** A riven as the game shows it; its id is made from what makes it (`rivenIdOf`, ABA-509). */
export type RivenInput = {
  readonly name: string;
  readonly gameVersion: string;
  readonly slot: Slot;
  readonly classes?: readonly WeaponClass[];
  /** Its weapon's family, which it fits alone: the weapon and its variants. */
  readonly family?: string;
  /** Each stat as the game shows it: 136.7 for "+136.7%", 1.46 for "x1.46", 2.7 for "2.7m". */
  readonly stats: readonly { readonly stat: RivenStatId; readonly shown: number }[];
  /** The rank it is at, 0 to 8, which its stats are shown at. Absent: 8. */
  readonly rank?: number;
  /** Its drain as the card shows it, at its rank. Absent: 10, and one more a rank. */
  readonly drain?: number;
  readonly polarity?: Polarity;
};

export type RivenResult =
  | { readonly ok: true; readonly module: Module; readonly leftOut: readonly string[] }
  | { readonly ok: false; readonly problems: readonly string[] };

/** A decimal as typed, without the noise binary adds: 1.46 − 1 is 0.46, not 0.45999999999999996. */
const decimal = (value: number) => Number(value.toFixed(10));

const FROM_SHOWN: Readonly<Record<Shown, (shown: number) => number>> = {
  percent: (shown) => decimal(shown / 100),
  multiplier: (shown) => decimal(shown - 1),
  amount: (shown) => shown,
};

/** What a stat shown at a rank is at max rank: × 9 ÷ (rank + 1), a multiplier on its bonus. */
const AT_MAX: Readonly<Record<Shown, (shown: number, scale: number) => number>> = {
  percent: (shown, scale) => shown * scale,
  multiplier: (shown, scale) => 1 + (shown - 1) * scale,
  amount: (shown, scale) => shown * scale,
};

const effectsOf = (stat: RivenStat, shown: number): readonly Effect[] => {
  if (stat.bucket === undefined) return [];
  const value = FROM_SHOWN[stat.shown](shown);
  const effect: Effect = {
    bucket: stat.bucket,
    op: stat.op ?? 'STACKING_MULTIPLY',
    value,
    ...(stat.onlyOn === undefined ? {} : { filter: { attackTags: [stat.onlyOn] } }),
  };
  return stat.heavyToo === true
    ? [effect, { ...effect, filter: { attackTags: ['heavy'] } }]
    : [effect];
};

const rankProblems = (rank: number) =>
  Number.isInteger(rank) && rank >= 0 && rank <= MAX_RANK
    ? []
    : [`A riven's rank is a whole number from 0 to ${String(MAX_RANK)}`];

const problemsOf = ({ stats, rank = MAX_RANK }: RivenInput): readonly string[] => {
  const ids = stats.map(({ stat }) => stat);
  const spliced = ids.filter((stat) => RIVEN_STATS[stat].spliced === true);
  return [
    ...(ids.length > MOST_STATS ? [`A riven has at most ${MOST_STATS} stats`] : []),
    ...(spliced.length > 1 ? ['A riven has at most one spliced trait'] : []),
    ...(new Set(ids).size < ids.length ? ['A riven has each stat once'] : []),
    ...rankProblems(rank),
  ];
};

/** A riven from its stats as the game shows them: a user's module (BIBLE §13, ABA-170). */
export const rivenOf = (input: RivenInput): RivenResult => {
  const { name, gameVersion, slot, classes, family, rank = MAX_RANK, drain, polarity } = input;
  const problems = problemsOf(input);
  if (problems.length > 0) return { ok: false, problems };
  const scale = (MAX_RANK + 1) / (rank + 1);
  const stats = input.stats.map(({ stat, shown }) => ({
    stat,
    shown: decimal(AT_MAX[RIVEN_STATS[stat].shown](shown, scale)),
  }));

  const parts = {
    compat: {
      slots: [slot],
      ...(classes === undefined ? {} : { classes }),
      ...(family === undefined ? {} : { families: [family] }),
    },
    effects: stats.flatMap(({ stat, shown }) => effectsOf(RIVEN_STATS[stat], shown)),
    drain: drain === undefined ? DRAIN : drain - rank,
    ...(polarity === undefined ? {} : { polarity }),
    description: stats.map(({ stat, shown }) => lineOf(stat, shown)),
  };
  const parsed = moduleSchema.safeParse({
    id: rivenIdOf(parts),
    name,
    source: SOURCE,
    gameVersion,
    kind: 'riven',
    rank: { max: MAX_RANK, perRank: 'linear' },
    ...parts,
  });
  if (!parsed.success) return { ok: false, problems: parsed.error.issues.map((i) => i.message) };

  const leftOut = stats.flatMap(({ stat }) => {
    const reason = RIVEN_STATS[stat].leftOut;
    return reason === undefined ? [] : [`${RIVEN_LABELS[stat]}: the engine leaves out ${reason}`];
  });
  return { ok: true, module: parsed.data, leftOut };
};
