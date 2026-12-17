import { aggregate, joinTotals } from '@/build/aggregate';
import type { DotRule } from '@/build/dotRules';
import { memberTotal } from '@/build/stats/moddedStat';
import type { BucketTotals } from '@/build/totalBuckets';
import { factor } from '@/resolve/factors/factor';
import type { Factor } from '@/trace/hitTrace';

/**
 * Status damage, with the status's own: an Emerald Archon Shard's Toxin adds to the Elementalists'
 * (the wiki's Archon Shard page).
 */
export const statusDamageFactor = (
  procTotals: BucketTotals,
  { status }: Pick<DotRule, 'status'>,
): Factor => {
  const total = joinTotals(
    memberTotal(procTotals, 'status.damage'),
    memberTotal(procTotals, `status.damageOf.${status}`),
  );
  return factor('statusDamage', aggregate(total, 1), total.contributions);
};
