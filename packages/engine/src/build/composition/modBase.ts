import type { Attack } from '@abacus/data/schema/attack';

import { aggregate, totalOf } from '@/build/aggregate';
import type { ModdedStat } from '@/build/stats/moddedStat';
import { totalIn, whereAny } from '@/build/stats/moddedStat';
import type { BucketTotals } from '@/build/totalBuckets';

/**
 * The share of Condition Overload's bonuses an attack adds to the others: the wiki's page lists
 * its own, and an AoE attack it doesn't list takes none (BIBLE §5).
 */
export const overloadShare = ({ gunCOMode, flags }: Attack): number => {
  if (gunCOMode === 'none') return 0;
  if (typeof gunCOMode === 'object') return gunCOMode.partial;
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
  return { ...modded, value: Math.max(value, 0), totals: [...modded.totals, ...own] };
};

/**
 * (Total base damage + base bonuses) × (1 + damage.base), with Condition Overload's bonuses as the
 * attack takes them (its `gunCOMode`, the wiki's Condition Overload (Mechanic) page, BIBLE §5):
 * beside the others, as a share of them, times them, or not at all. Beside them, they count the
 * weapon's own base alone, not what an Incarnon evolution adds to it (the page, T-95).
 */
const bonusedBase = (base: number, totals: BucketTotals, attack: Attack): ModdedStat => {
  const based = totalIn(totals, 'base.damage');
  const start = basedDamage(base, totals);
  const bonus = totalIn(totals, 'damage.base');
  const overload = totalIn(totals, 'damage.conditionOverload');
  if (attack.gunCOMode === 'multiplicative') {
    const value = aggregate(bonus, start) * aggregate(overload, 1);
    return { base, value: Math.max(value, 0), totals: [...whereAny(based), bonus, overload] };
  }
  const share = overloadShare(attack) * (start === 0 ? 0 : base / start);
  const taken = share === 0 ? [] : overload.contributions;
  const added = taken.map((each) => ({ ...each, value: each.value * share }));
  const joined = totalOf(bonus.bucket, [...bonus.contributions, ...added], bonus);
  return {
    base,
    value: Math.max(aggregate(joined, start), 0),
    totals: [...whereAny(based), joined],
  };
};

/** The modded base: with its bonuses, then times each multiplier of its own (Seismic Wave's). */
export const modBase = (base: number, totals: BucketTotals, attack: Attack): ModdedStat =>
  withOwn(bonusedBase(base, totals, attack), totals);
