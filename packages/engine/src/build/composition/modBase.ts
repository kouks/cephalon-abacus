import type { Attack } from '@abacus/data/schema/attack';

import { aggregate, totalOf } from '@/build/aggregate';
import type { ModdedStat } from '@/build/stats/moddedStat';
import { totalIn } from '@/build/stats/moddedStat';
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

/**
 * Total base damage × (1 + damage.base), with Condition Overload's bonuses as the attack takes them
 * (its `gunCOMode`, the wiki's Condition Overload (Mechanic) page, BIBLE §5): beside the others,
 * as a share of them, times them, or not at all.
 */
export const modBase = (base: number, totals: BucketTotals, attack: Attack): ModdedStat => {
  const bonus = totalIn(totals, 'damage.base');
  const overload = totalIn(totals, 'damage.conditionOverload');
  if (attack.gunCOMode === 'multiplicative') {
    const value = aggregate(bonus, base) * aggregate(overload, 1);
    return { base, value: Math.max(value, 0), totals: [bonus, overload] };
  }
  const share = overloadShare(attack);
  const taken = share === 0 ? [] : overload.contributions;
  const added = taken.map((each) => ({ ...each, value: each.value * share }));
  const joined = totalOf(bonus.bucket, [...bonus.contributions, ...added], bonus);
  return { base, value: Math.max(aggregate(joined, base), 0), totals: [joined] };
};
