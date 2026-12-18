import { aggregate, joinTotals } from '@/build/aggregate';
import { chainSteps } from '@/build/steps';
import type { BucketTotals } from '@/build/totalBuckets';

import type { ModdedStat } from './moddedStat';
import { totalIn, whereAny } from './moddedStat';

/** (base + base bonuses) × (1 + relative + per combo tier) + flat, as crit chance (Weeping Wounds). */
export const modStatusChance = (base: number, totals: BucketTotals): ModdedStat => {
  const added = totalIn(totals, 'base.statusChance');
  const relative = totalIn(totals, 'status.chance');
  const combo = totalIn(totals, 'status.chanceCombo');
  const flat = totalIn(totals, 'status.chanceFlat');
  const joined = joinTotals(relative, combo);
  const value = aggregate(flat, aggregate(joined, aggregate(added, base)));
  const steps = chainSteps([added, joined, flat], base);
  return { base, value, totals: [...whereAny(added), relative, combo, flat], steps };
};
