import type { Effect } from '@/schema/effect';
import type { Module } from '@/schema/module';
import { moduleSchema } from '@/schema/module';
import { USER_PREFIX } from '@/schema/primitives';
import type { Slot, WeaponClass } from '@/schema/weaponClass';

import type { RivenStat, RivenStatId, Shown } from './rivenStats';
import { RIVEN_STATS } from './rivenStats';

const SOURCE = 'https://wiki.warframe.com/w/Riven_Mods';

/** A riven's stats besides its spliced trait (the wiki's Riven Mods page). */
const MOST_STATS = 4;

export type RivenInput = {
  readonly id: string;
  readonly name: string;
  readonly gameVersion: string;
  readonly slot: Slot;
  readonly classes?: readonly WeaponClass[];
  /** Each stat as the game shows it: 136.7 for "+136.7%", 1.46 for "x1.46", 2.7 for "2.7m". */
  readonly stats: readonly { readonly stat: RivenStatId; readonly shown: number }[];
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

const effectsOf = (stat: RivenStat, shown: number): readonly Effect[] => {
  if (stat.bucket === undefined) return [];
  const value = FROM_SHOWN[stat.shown](shown);
  const effect: Effect = { bucket: stat.bucket, op: stat.op ?? 'STACKING_MULTIPLY', value };
  return stat.heavyToo === true
    ? [effect, { ...effect, filter: { attackTags: ['heavy'] } }]
    : [effect];
};

const problemsOf = ({ id, stats }: RivenInput): readonly string[] => {
  const ids = stats.map(({ stat }) => stat);
  const splicedCount = ids.filter((stat) => RIVEN_STATS[stat].spliced === true).length;
  return [
    ...(id.startsWith(USER_PREFIX)
      ? []
      : [`A riven is a user's item: its id starts "${USER_PREFIX}"`]),
    ...(ids.length - splicedCount > MOST_STATS ? [`A riven has at most ${MOST_STATS} stats`] : []),
    ...(splicedCount > 1 ? ['A riven has at most one spliced trait'] : []),
    ...(new Set(ids).size < ids.length ? ['A riven has each stat once'] : []),
  ];
};

/** A riven from its stats as the game shows them: a user's module (BIBLE §13, ABA-170). */
export const rivenOf = (input: RivenInput): RivenResult => {
  const { id, name, gameVersion, slot, classes, stats } = input;
  const problems = problemsOf(input);
  if (problems.length > 0) return { ok: false, problems };

  const parsed = moduleSchema.safeParse({
    id,
    name,
    source: SOURCE,
    gameVersion,
    kind: 'riven',
    compat: { slots: [slot], ...(classes === undefined ? {} : { classes }) },
    effects: stats.flatMap(({ stat, shown }) => effectsOf(RIVEN_STATS[stat], shown)),
  });
  if (!parsed.success) return { ok: false, problems: parsed.error.issues.map((i) => i.message) };

  const leftOut = stats.flatMap(({ stat }) => {
    const reason = RIVEN_STATS[stat].leftOut;
    return reason === undefined ? [] : [`${stat}: ${reason}`];
  });
  return { ok: true, module: parsed.data, leftOut };
};
