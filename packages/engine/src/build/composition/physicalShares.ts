import type { Library } from '@abacus/data/load/library';
import type { DamageType } from '@abacus/data/schema/damageType';

import { aggregate } from '@/build/aggregate';
import type { ModdedStat } from '@/build/stats/moddedStat';
import { memberTotal, totalIn } from '@/build/stats/moddedStat';
import { bucketSteps, floored } from '@/build/steps';
import type { BucketTotals } from '@/build/totalBuckets';

import type { BaseDamage } from './baseDamage';

type Shares = ReadonlyMap<DamageType, ModdedStat>;

type Context = { readonly library: Library; readonly totals: BucketTotals };

/**
 * Physical bonuses scale what the attack has: +Slash does nothing for one without Slash. A type they
 * take below zero is gone.
 */
const modded = ({ total, parts }: BaseDamage, { library, totals }: Context): Shares => {
  const shares = new Map<DamageType, number>();
  for (const { type, amount } of parts) {
    if (library.damageTypes.get(type)?.group !== 'physical') continue;
    shares.set(type, (shares.get(type) ?? 0) + amount / total);
  }
  return new Map(
    [...shares].map(([type, base]) => {
      const bonus = memberTotal(totals, `damage.ips.${type}`);
      const steps = floored(bucketSteps(bonus, base), base);
      return [type, { base, value: Math.max(aggregate(bonus, base), 0), totals: [bonus], steps }];
    }),
  );
};

/**
 * A share of the whole base, elements included, spread over the physical types by their shares
 * after physical bonuses and added after them (Phoenix Talons: the wiki's Focus/Madurai page, T-15).
 * An attack with no physical damage gets none of it.
 */
const spread = (shares: Shares, totals: BucketTotals): Shares => {
  const fromBase = totalIn(totals, 'damage.ipsFromBase');
  const share = aggregate(fromBase, 1) - 1;
  const physical = [...shares.values()].reduce((sum, { value }) => sum + value, 0);
  if (share === 0 || physical === 0) return shares;
  // Each type takes the share by its own: its part of the share is its part of the physical types.
  const parts = fromBase.contributions.map((contribution) => ({
    value: contribution.value / physical,
    contribution,
    scaled: { by: 1 / physical, why: 'spread' as const },
  }));
  return new Map(
    [...shares].map(([type, stat]) => {
      const value = stat.value * (1 + share / physical);
      const spread = { how: 'stack' as const, from: stat.value, value, parts };
      return [
        type,
        { ...stat, value, totals: [...stat.totals, fromBase], steps: [...stat.steps, spread] },
      ];
    }),
  );
};

/** Each physical type's share of base damage, with its bonuses (BIBLE §5, §6). */
export const physicalShares = (base: BaseDamage, context: Context): Shares =>
  spread(modded(base, context), context.totals);
