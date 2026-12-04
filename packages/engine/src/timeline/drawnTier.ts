import type { TierDealt } from '@/resolve/dealtOnLayers';
import type { HitResult } from '@/resolve/resolveHit';

type Drawn = { readonly hit: HitResult; readonly dealt: readonly TierDealt[] };

/**
 * A hit as the roller picked its crit tiers (BIBLE §9). Drawn, it is one tier, and the hit becomes
 * that tier alone, so its damage, its DoT seeds and what it leaves are the tier's. In expected value
 * the tiers stay a mix, as likely as each.
 */
export const asDrawn = ({ hit, dealt }: Drawn, picked: ReadonlyMap<TierDealt, number>): Drawn => {
  const [only, ...more] = [...picked.keys()];
  const tier = hit.tiers.find((each) => each.tier === only?.tier);
  if (only === undefined || more.length > 0 || tier === undefined) return { hit, dealt };
  const dots = hit.trace.dots
    .filter((dot) => dot.tier === only.tier)
    .map((dot) => ({ ...dot, chance: 1 }));
  const { perType, total } = tier;
  return {
    hit: {
      ...hit,
      perType,
      total,
      tiers: [{ ...tier, chance: 1 }],
      trace: { ...hit.trace, perType, dots },
    },
    dealt: [{ ...only, chance: 1 }],
  };
};
