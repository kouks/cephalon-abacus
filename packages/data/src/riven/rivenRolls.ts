/**
 * What a riven's stats can roll, and the name their rolls give it (the wiki's Riven Mods page,
 * BIBLE §13, ABA-342). A stat is v = b × 10 × (rank + 1) × 1.2 × L × W: `b` its coefficient for
 * the weapon's class (`rivens.json`), 1.2 every riven's disposition, L the weight its riven's
 * counts give a bonus or a malus, and W its roll, 0.9 to 1.1.
 */
import type { RivenKind, RivenTrait } from '@/schema/rivenTrait';

import { MAX_RANK } from './rivenOf';
import type { Shown } from './rivenStats';
import { RIVEN_STATS } from './rivenStats';

/** Every riven's since Hotfix 44.1.3, which removed dispositions. */
const DISPOSITION = 1.2;

const LEAST_ROLL = 0.9;
const MOST_ROLL = 1.1;

/** A riven's positive and negative stats, its spliced trait among the positives. */
export type RivenCounts = { readonly positives: number; readonly negatives: number };

type Weight = { readonly bonus: number; readonly malus?: number };

/** L, by "positives+negatives": no riven has other counts. */
const WEIGHTS: Readonly<Record<string, Weight>> = {
  '2+0': { bonus: 0.99 },
  '2+1': { bonus: 1.2375, malus: -0.495 },
  '3+0': { bonus: 0.75 },
  '3+1': { bonus: 0.9375, malus: -0.75 },
};

export type RollOptions = {
  readonly kind: RivenKind;
  readonly counts: RivenCounts;
  /** A negative stat, which takes the malus. */
  readonly curse?: boolean;
  /** The rank its stats are shown at, 0 to 8. Absent: 8. */
  readonly rank?: number;
};

/** How the game shows v, and how many decimals it rounds to. */
const SHOWN: Readonly<
  Record<Shown, { readonly of: (v: number) => number; readonly decimals: number }>
> = {
  percent: { of: (v) => v * 100, decimals: 1 },
  multiplier: { of: (v) => 1 + v, decimals: 2 },
  amount: { of: (v) => v, decimals: 1 },
};

const UNSHOWN: Readonly<Record<Shown, (shown: number) => number>> = {
  percent: (shown) => shown / 100,
  multiplier: (shown) => shown - 1,
  amount: (shown) => shown,
};

const signOf = (trait: RivenTrait) => (RIVEN_STATS[trait.id].negated === true ? -1 : 1);

/** v at a roll, worked out step by step in 32-bit floats, as the game does. */
const valueAt = (trait: RivenTrait, options: RollOptions, roll: number): number | undefined => {
  const { kind, counts, curse = false, rank = MAX_RANK } = options;
  const b = trait.coefficients[kind];
  const weight = WEIGHTS[`${String(counts.positives)}+${String(counts.negatives)}`];
  const level = curse ? weight?.malus : weight?.bonus;
  if (b === undefined || level === undefined) return undefined;
  const factors = [10, rank + 1, DISPOSITION, level, roll];
  return factors.reduce((v, factor) => Math.fround(v * Math.fround(factor)), Math.fround(b));
};

const shownOf = (trait: RivenTrait, value: number) => {
  const { of, decimals } = SHOWN[RIVEN_STATS[trait.id].shown];
  return Number(of(signOf(trait) * value).toFixed(decimals));
};

/**
 * Whether a stat shown as `shown` is a negative one: of the sign its stat doesn't roll as a
 * positive (−5% Recoil is a positive). Undefined where the kind can't roll it.
 */
export const isCurse = (trait: RivenTrait, kind: RivenKind, shown: number) => {
  const b = trait.coefficients[kind];
  if (b === undefined) return undefined;
  return signOf(trait) * Math.sign(b) * UNSHOWN[RIVEN_STATS[trait.id].shown](shown) < 0;
};

export type RivenRange = { readonly least: number; readonly most: number };

/**
 * The least and the most a stat shows, rounded as the game shows it: Critical Damage on a rifle
 * with 3 positives and a negative, 121.5 to 148.5. Undefined where the class can't roll the stat,
 * or no riven has the counts.
 */
export const rivenRange = (trait: RivenTrait, options: RollOptions): RivenRange | undefined => {
  const least = valueAt(trait, options, LEAST_ROLL);
  const most = valueAt(trait, options, MOST_ROLL);
  if (least === undefined || most === undefined) return undefined;
  const ends = [shownOf(trait, least), shownOf(trait, most)];
  return { least: Math.min(...ends), most: Math.max(...ends) };
};

/** The roll W a stat shown as `shown` is at: 0.9 to 1.1, give or take the game's rounding. */
export const rollOf = (trait: RivenTrait, options: RollOptions, shown: number) => {
  const unit = valueAt(trait, options, 1);
  if (unit === undefined) return undefined;
  return (signOf(trait) * UNSHOWN[RIVEN_STATS[trait.id].shown](shown)) / unit;
};

export type Rolled = { readonly trait: RivenTrait; readonly roll: number };

/**
 * A riven's name from its positive stats' rolls: "CoreSuffix" from two (Visitis), and
 * "Prefix-CoreSuffix" from three (Sati-critaata). The highest roll gives the prefix, the next the
 * core and the lowest the suffix; a negative stat isn't in it. Undefined for other counts.
 */
export const rivenNameOf = (positives: readonly Rolled[]): string | undefined => {
  if (positives.length < 2 || positives.length > 3) return undefined;
  const traits = [...positives].sort((a, b) => b.roll - a.roll).map(({ trait }) => trait);
  const words = [...traits.slice(0, -1).map(({ prefix }) => prefix), traits.at(-1)?.suffix];
  const known = words.filter((word): word is string => word !== undefined);
  if (known.length < words.length) return undefined;
  const tail = known.slice(-2).join('').toLowerCase();
  return known.length === 3
    ? `${known[0] ?? ''}-${tail}`
    : `${tail.charAt(0).toUpperCase()}${tail.slice(1)}`;
};
