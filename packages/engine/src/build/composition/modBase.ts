import type { Attack } from '@abacus/data/schema/attack';

import { aggregate, totalOf } from '@/build/aggregate';
import type { ModdedStat } from '@/build/stats/moddedStat';
import { totalIn } from '@/build/stats/moddedStat';
import type { BucketTotals } from '@/build/totalBuckets';

/**
 * Total base damage × (1 + damage.base), with Condition Overload's bonuses as the attack takes them
 * (its `gunCOMode`, the wiki's Condition Overload (Mechanic) page, BIBLE §5): beside the others,
 * as a share of them, or times them.
 */
export const modBase = (base: number, totals: BucketTotals, { gunCOMode }: Attack): ModdedStat => {
  const bonus = totalIn(totals, 'damage.base');
  const overload = totalIn(totals, 'damage.conditionOverload');
  if (gunCOMode === 'multiplicative') {
    const value = aggregate(bonus, base) * aggregate(overload, 1);
    return { base, value: Math.max(value, 0), totals: [bonus, overload] };
  }
  const share = gunCOMode?.partial ?? 1;
  const added = overload.contributions.map((each) => ({ ...each, value: each.value * share }));
  const joined = totalOf(bonus.bucket, [...bonus.contributions, ...added], bonus);
  return { base, value: Math.max(aggregate(joined, base), 0), totals: [joined] };
};
