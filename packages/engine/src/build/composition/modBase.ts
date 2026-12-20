import type { Attack } from '@abacus/data/schema/attack';

import type { BucketTotal } from '@/build/aggregate';
import { aggregate, totalOf } from '@/build/aggregate';
import type { ModdedStat } from '@/build/stats/moddedStat';
import { totalIn, whereAny } from '@/build/stats/moddedStat';
import { bucketSteps, chainSteps, floored, partIn } from '@/build/steps';
import type { BucketTotals } from '@/build/totalBuckets';
import type { Contribution } from '@/build/types';

/** The share of Condition Overload's bonuses that multiplies the others, or undefined where they add. */
const timesOverload = ({ gunCOMode }: Attack): number | undefined => {
  if (gunCOMode === 'multiplicative') return 1;
  if (typeof gunCOMode !== 'object' || 'partial' in gunCOMode) return undefined;
  return gunCOMode.multiplicative;
};

/**
 * The share of Condition Overload's bonuses an attack adds to the others: the wiki's page lists
 * its own, and an AoE attack it doesn't list takes none (BIBLE §5).
 */
export const overloadShare = (attack: Attack): number => {
  const { gunCOMode, flags } = attack;
  if (gunCOMode === 'none' || timesOverload(attack) !== undefined) return 0;
  if (typeof gunCOMode === 'object' && 'partial' in gunCOMode) return gunCOMode.partial;
  return flags?.includes('isAoE') === true ? 0 : 1;
};

/** Total base damage with what adds to it (an evolution's "Increase Base Damage"), before mods. */
export const basedDamage = (base: number, totals: BucketTotals): number =>
  aggregate(totalIn(totals, 'base.damage'), base);

const OWN = 'damage.multiplier.';

/**
 * Each multiplier of its own on base damage: Seismic Wave's "multiplicative to base damage" (its
 * page, ABA-502). One with nothing on it is left out.
 */
const ownMultipliers = (totals: BucketTotals) =>
  [...totals]
    .filter(([bucket, total]) => bucket.startsWith(OWN) && total.contributions.length > 0)
    .map(([, total]) => total);

/** The multipliers of its own, times each other: 1 where there are none. */
export const ownProduct = (totals: BucketTotals) =>
  ownMultipliers(totals).reduce((product, total) => product * aggregate(total, 1), 1);

/** The modded base, times each multiplier of its own, which the trace shows beside its bonuses. */
const withOwn = (modded: ModdedStat, totals: BucketTotals): ModdedStat => {
  const own = ownMultipliers(totals);
  if (own.length === 0) return modded;
  const value = modded.value * ownProduct(totals);
  // shortcut: one step of every own multiplier, times each; a bucket with two would add them first.
  const parts = own.flatMap((total) => total.contributions.map(partIn(total)));
  const each = { how: 'each' as const, from: modded.value, value, parts };
  return {
    ...modded,
    value: Math.max(value, 0),
    totals: [...modded.totals, ...own],
    steps: floored([...modded.steps, each], modded.value),
  };
};

/** Condition Overload's bonuses at the share an attack takes of them, each as its part of a step. */
const atShare = (overload: BucketTotal, share: number) => {
  const taken = share === 0 ? [] : overload.contributions;
  const added = taken.map((each) => ({ ...each, value: each.value * share }));
  const partOf = (contribution: Contribution) =>
    added.includes(contribution)
      ? { value: contribution.value, contribution, scaled: { by: share, why: 'overload' as const } }
      : { value: contribution.value, contribution };
  return { added, partOf };
};

type Based = { readonly base: number; readonly start: number; readonly totals: BucketTotals };

/** The base with its bonuses, times Condition Overload's at the share the attack takes of them. */
const timesShare = ({ base, start, totals }: Based, share: number): ModdedStat => {
  const based = totalIn(totals, 'base.damage');
  const bonus = totalIn(totals, 'damage.base');
  const whole = totalIn(totals, 'damage.conditionOverload');
  const { added, partOf } = atShare(whole, share);
  const overload = share === 1 ? whole : totalOf(whole.bucket, added, whole);
  const bonused = aggregate(bonus, start);
  const value = bonused * aggregate(overload, 1);
  const times = bucketSteps(overload, 1, share === 1 ? undefined : partOf);
  const parts = times.flatMap((step) => step.parts);
  const steps = [
    ...chainSteps([based, bonus], base),
    ...(parts.length === 0 ? [] : [{ how: 'stack' as const, from: bonused, value, parts }]),
  ];
  return {
    base,
    value: Math.max(value, 0),
    totals: [...whereAny(based), bonus, overload],
    steps: floored(steps, base),
  };
};

/**
 * (Total base damage + base bonuses) × (1 + damage.base), with Condition Overload's bonuses as the
 * attack takes them (its `gunCOMode`, the wiki's Condition Overload (Mechanic) page, BIBLE §5):
 * beside the others, as a share of them, times them (whole or a share), or not at all. Beside them, they count the
 * weapon's own base alone, not what an Incarnon evolution adds to it (the page, T-95).
 */
const bonusedBase = (base: number, totals: BucketTotals, attack: Attack): ModdedStat => {
  const start = basedDamage(base, totals);
  const times = timesOverload(attack);
  if (times !== undefined) return timesShare({ base, start, totals }, times);
  const based = totalIn(totals, 'base.damage');
  const bonus = totalIn(totals, 'damage.base');
  const share = overloadShare(attack) * (start === 0 ? 0 : base / start);
  const { added, partOf } = atShare(totalIn(totals, 'damage.conditionOverload'), share);
  const joined = totalOf(bonus.bucket, [...bonus.contributions, ...added], bonus);
  const steps = [...bucketSteps(based, base), ...bucketSteps(joined, start, partOf)];
  return {
    base,
    value: Math.max(aggregate(joined, start), 0),
    totals: [...whereAny(based), joined],
    steps: floored(steps, base),
  };
};

/** The modded base: with its bonuses, then times each multiplier of its own (Seismic Wave's). */
export const modBase = (base: number, totals: BucketTotals, attack: Attack): ModdedStat =>
  withOwn(bonusedBase(base, totals, attack), totals);
