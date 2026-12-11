import type { TierDealt } from '@/resolve/dealtOnLayers';
import { isSameTier } from '@/resolve/crit/critTiers';
import type { HitResult } from '@/resolve/resolveHit';
import { tierFactors } from '@/resolve/tierFactors';

type Drawn = { readonly hit: HitResult; readonly dealt: readonly TierDealt[] };

/**
 * A hit as the roller picked its crit tiers (BIBLE §9). Drawn, it is one tier, and the hit becomes
 * that tier alone, so its damage, its factors, its DoT seeds and what it leaves are the tier's. In expected value
 * the tiers stay a mix, as likely as each.
 */
export const asDrawn = ({ hit, dealt }: Drawn, picked: ReadonlyMap<TierDealt, number>): Drawn => {
  const [only, ...more] = [...picked.keys()];
  const tier = only && hit.tiers.find((each) => isSameTier(each, only));
  if (only === undefined || more.length > 0 || tier === undefined) return { hit, dealt };
  const dots = hit.trace.dots
    .filter((dot) => isSameTier({ ...dot, chance: 0 }, only))
    .map((dot) => ({ ...dot, chance: 1 }));
  const { perType, total } = tier;
  return {
    hit: {
      ...hit,
      perType,
      total,
      tiers: [{ ...tier, chance: 1 }],
      trace: {
        ...hit.trace,
        factors: tierFactors(hit.trace.factors, { ...tier, multiplier: hit.crit.multiplier.value }),
        perType,
        dots,
        critTier: tier.tier,
      },
    },
    dealt: [{ ...only, chance: 1 }],
  };
};
