import type { Attack } from '@abacus/data/schema/attack';

import type { Assumptions } from '@/assumptions';
import type { BucketTotal } from '@/build/aggregate';
import { aggregate } from '@/build/aggregate';
import { modCritChance } from '@/build/stats/critChance';
import type { CritMultiplier } from '@/build/stats/critMultiplier';
import { modCritMultiplier } from '@/build/stats/critMultiplier';
import type { ModdedStat } from '@/build/stats/moddedStat';
import type { BucketTotals } from '@/build/totalBuckets';

import type { TierChance, TierRaise } from './critTiers';
import { critTiers, expectedCrit } from './critTiers';

/** Where a hit lands, as far as crits go. The totals already know if it is a weak point. */
export type CritLocation = {
  /** What the part multiplies the crit multiplier by: 2 on most heads. Absent: 1. */
  readonly headcrit?: number;
  readonly raises?: readonly TierRaise[];
};

/** A hit's crit, with the terms behind its chance and multiplier. */
export type HitCrit = {
  readonly chance: ModdedStat;
  readonly multiplier: CritMultiplier;
  readonly tiers: readonly TierChance[];
  /** The totals behind the chance to raise a crit's tier: the Vigilante set's. */
  readonly raised: readonly BucketTotal[];
  /** What crits multiply damage by on average. */
  readonly expected: number;
};

type Context = CritLocation & {
  /** Every bucket's total for this hit: its scope and body part. */
  readonly totals: BucketTotals;
  readonly assumptions: Assumptions;
};

/**
 * The chance to raise a crit's tier by one, yellow to orange and orange to red (the wiki's Vigilante
 * Set page: "X% chance for +100% flat crit chance on crits", 5% a piece), after the part's own raises.
 */
const enhanceOf = (totals: BucketTotals) => {
  const total = totals.get('crit.enhance');
  const chance = total === undefined ? 0 : Math.min(aggregate(total, 0), 1);
  const raises: readonly TierRaise[] = chance > 0 ? [{ chance, from: 1 }] : [];
  return { raised: total === undefined ? [] : [total], raises };
};

export const hitCrit = (attack: Attack, context: Context): HitCrit => {
  const chance = modCritChance(attack, context.totals);
  const multiplier = modCritMultiplier(attack, context);
  const { raised, raises } = enhanceOf(context.totals);
  const tiers = critTiers(chance.value, [...(context.raises ?? []), ...raises]);
  return { chance, multiplier, tiers, raised, expected: expectedCrit(tiers, multiplier.value) };
};
