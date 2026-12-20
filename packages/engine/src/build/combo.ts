import { must } from '@abacus/data/assert';
import type { Reference } from '@abacus/data/load/library';
import type { Attack } from '@abacus/data/schema/attack';
import type { Scenario } from '@abacus/data/schema/scenario';
import type { Weapon } from '@abacus/data/schema/weapon';

import { aggregate } from './aggregate';
import { selectionOf } from './selectEffects';
import { totalIn } from './stats/moddedStat';
import type { Tennokai } from './tennokai';
import { tennokaiOf } from './tennokai';
import type { BucketTotals } from './totalBuckets';
import { totalBuckets } from './totalBuckets';
import type { Collected } from './types';

/** The hits a tier takes, the multiplier most weapons stop at, and the shortest timer (the wiki's Melee Combo). */
const HITS_PER_TIER = 20;
const MOST = 12;
const SHORTEST = 0.1;

/** A melee weapon's combo counter: where it is, and the rules it keeps to (BIBLE §12). */
export type Combo = {
  /** The count it is at: the scenario's, and never below the initial combo. */
  readonly count: number;
  /** What it falls back to once its timer runs out. */
  readonly initial: number;
  /** The seconds a hit keeps it going. */
  readonly duration: number;
  /** The chance of one more point a hit: never below none. */
  readonly chance: number;
  /**
   * The chance a hit adds to it at all, where a riven's −56% leaves the combo chances below none: 44%
   * with no other (Pavel, ABA-612). Absent: every hit does.
   */
  readonly gain?: number;
  /** The share of the count a heavy attack keeps: Heavy Attack Efficiency, at most 90%. */
  readonly efficiency: number;
  /** The multiplier it stops at. */
  readonly most: number;
  /** Tennokai, where a module enables it. Absent: not enabled. */
  readonly tennokai?: Tennokai;
  /** Each status whose damage adds a hit, by its chance a time: Relentless Combination's Bleed. */
  readonly onStatus?: ReadonlyMap<string, number>;
  /** The hits each ability cast adds: Surging Dash's (ABA-543). Absent: none. */
  readonly onCast?: number;
  /** The hits a companion's attacks add a second: Tandem Bond's (ABA-534). Absent: none. */
  readonly perSecond?: number;
};

/**
 * The count a heavy attack keeps of its share of the count: whole and rounded up if
 * `heavyKeepsWholeCount`, as T-15 read it (47 at 60% keeps 29), less a hair for a share such as
 * 50 × 0.6000000000000001 that is whole in the game.
 */
export const keptCount = (share: number, whole: boolean): number =>
  whole ? Math.max(0, Math.ceil(share - 1e-9)) : share;

/** A heavy attack or heavy slam: × the combo multiplier, and it spends the combo (BIBLE §12). */
export const isHeavy = ({ flags }: Attack): boolean => flags?.includes('heavy') === true;

/** A cast of an ability with a combo counter: × the multiplier, which it keeps (Landslide, ABA-539). */
export const isAbilityCombo = ({ flags }: Attack): boolean =>
  flags?.includes('abilityCombo') === true;

/** A heavy attack on a Tennokai opportunity, which keeps the combo (BIBLE §12). */
export const isTennokai = ({ flags }: Attack): boolean => flags?.includes('tennokai') === true;

/** A heavy attack as a Tennokai one: with the `tennokai` tag, which Tennokai's mods filter on. */
export const asTennokai = (heavy: Attack): Attack => ({
  ...heavy,
  flags: [...(heavy.flags ?? []), 'tennokai'],
});

/** 1x below 20 hits, then 1x more every 20, up to the weapon's most: 12x at 220 (BIBLE §12). */
export const comboMultiplier = (count: number, most = MOST): number =>
  Math.min(1 + Math.floor(count / HITS_PER_TIER), most);

/** The count a multiplier starts at: 120 for 7x, and no more than the most's, where it stops. */
export const comboCount = (multiplier: number, most = multiplier): number =>
  HITS_PER_TIER * (Math.min(multiplier, most) - 1);

export type Equipped = {
  readonly weapon: Weapon;
  readonly collected: Collected;
  readonly library: Pick<Reference, 'buckets' | 'factions'>;
};

const totalsOf = ({ weapon, collected, library }: Equipped) => {
  const first = must(weapon.attacks[0], 'A weapon has an attack');
  return totalBuckets(collected, library, { selection: selectionOf(weapon, first) });
};

const moddedIn = (totals: BucketTotals) => (bucket: string, base: number) =>
  aggregate(totalIn(totals, bucket), base);

/** A stat of the weapon's first attack as its modules leave it: a combo's buckets. */
export const moddedOf = (equipped: Equipped) => moddedIn(totalsOf(equipped));

const ON_STATUS = 'combo.onStatus.';

/** Each status whose damage adds a hit to the combo, by its chance a time (ABA-506). */
const onStatusOf = (totals: BucketTotals): ReadonlyMap<string, number> =>
  new Map(
    [...totals]
      .filter(([bucket, total]) => bucket.startsWith(ON_STATUS) && total.contributions.length > 0)
      .map(([bucket, total]) => [bucket.slice(ON_STATUS.length), aggregate(total, 0)]),
  );

/** An endless combo duration (Xoris's) as seconds: the timer never runs out. */
const secondsOf = (duration: number | 'endless') => (duration === 'endless' ? Infinity : duration);

/** What a hit adds and what else feeds the count, each but the chance only where a module says so. */
const gainsOf = (
  modded: ReturnType<typeof moddedIn>,
): Pick<Combo, 'chance' | 'gain' | 'onCast' | 'perSecond'> => {
  const chance = modded('combo.chance', 0);
  const onCast = modded('combo.onCast', 0);
  const perSecond = modded('combo.perSecond', 0);
  return {
    chance: Math.max(chance, 0),
    ...(chance < 0 ? { gain: Math.max(1 + chance, 0) } : {}),
    ...(onCast > 0 ? { onCast } : {}),
    ...(perSecond > 0 ? { perSecond } : {}),
  };
};

/** A melee weapon's combo, with its modules; none for any other weapon. */
export const comboOf = (
  build: Scenario['build'],
  { weapon, collected, library }: Equipped,
): Combo | undefined => {
  const { melee } = weapon;
  if (melee === undefined) return undefined;
  const totals = totalsOf({ weapon, collected, library });
  const modded = moddedIn(totals);
  const most = melee.comboMost ?? MOST;
  const initial = Math.min(modded('combo.initial', 0), comboCount(most));
  const tennokai = tennokaiOf(modded);
  const onStatus = onStatusOf(totals);
  return {
    count: Math.min(Math.max(build.combo ?? 0, initial), comboCount(most)),
    initial,
    duration: Math.max(modded('combo.duration', secondsOf(melee.comboDuration)), SHORTEST),
    efficiency: modded('heavy.efficiency', 0),
    most,
    ...(tennokai === undefined ? {} : { tennokai }),
    ...(onStatus.size === 0 ? {} : { onStatus }),
    ...gainsOf(modded),
  };
};
