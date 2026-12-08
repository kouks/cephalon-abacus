import { aggregate } from '@/build/aggregate';
import type { BucketTotals } from '@/build/totalBuckets';
import type { Contribution } from '@/build/types';
import type { Factor } from '@/trace/hitTrace';

import { factor } from './factor';

/** What the enemy takes less of, from enemy and mission modules: Eximus auras, mission binds. */
export const DAMAGE_TAKEN = 'enemy.damage';

/** An enemy's own damage reduction, as a contribution: the Summulyst's innate 30% (T-93). */
const innateOf = (reduction: number): Contribution => ({
  source: { id: 'innate', name: 'Innate damage reduction' },
  bucket: DAMAGE_TAKEN,
  op: 'MULTIPLY',
  value: -reduction,
});

/**
 * Π (1 + MULTIPLY) of what the enemy takes (BIBLE §10), its own damage reduction among them. It comes
 * after the least of 1 that armor leaves each type, so it has no least of its own.
 */
export const reductionFactor = (totals: BucketTotals, reduction = 0): Factor => {
  const total = totals.get(DAMAGE_TAKEN);
  const innate = reduction === 0 ? [] : [innateOf(reduction)];
  const contributions = [...(total?.contributions ?? []), ...innate];
  const value = (total === undefined ? 1 : aggregate(total, 1)) * (1 - reduction);
  return contributions.length === 0
    ? factor('reduction', 1)
    : factor('reduction', value, contributions);
};
