import type { Attack } from '@abacus/data/schema/attack';

import type { Assumptions } from '@/assumptions';
import type { BucketTotal } from '@/build/aggregate';
import { aggregate } from '@/build/aggregate';
import { modCritChance } from '@/build/stats/critChance';
import type { CritMultiplier } from '@/build/stats/critMultiplier';
import { modCritMultiplier } from '@/build/stats/critMultiplier';
import type { ModdedStat } from '@/build/stats/moddedStat';
import type { BucketTotals } from '@/build/totalBuckets';

import type { TierBoost, TierChance, TierRaise } from './critTiers';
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
  /** The totals behind a white hit's chance of more: Attrition's. */
  readonly boosted: readonly BucketTotal[];
  /** What crits multiply damage by on average, boosts aside. */
  readonly critOnly: number;
  /** What crits and boosts multiply damage by on average. */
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

/**
 * A white hit's chance of × (1 + bonus) more (the wiki's Laetum and Felarx pages, Devouring and
 * Devastating Attrition: "50% chance to deal +2000% damage on non-critical hits").
 */
const attritionOf = (totals: BucketTotals) => {
  const chance = totals.get('attrition.chance');
  const bonus = totals.get('attrition.damage');
  const odds = chance === undefined ? 0 : Math.min(aggregate(chance, 0), 1);
  if (chance === undefined || bonus === undefined || odds === 0) return { boosted: [], boosts: [] };
  const boosts: readonly TierBoost[] = [{ tier: 0, chance: odds, times: 1 + aggregate(bonus, 0) }];
  return { boosted: [chance, bonus], boosts };
};

export const hitCrit = (attack: Attack, context: Context): HitCrit => {
  const chance = modCritChance(attack, context.totals);
  const multiplier = modCritMultiplier(attack, context);
  const { raised, raises } = enhanceOf(context.totals);
  const { boosted, boosts } = attritionOf(context.totals);
  const allRaises = [...(context.raises ?? []), ...raises];
  const tiers = critTiers(chance.value, allRaises, boosts);
  const critOnly = expectedCrit(critTiers(chance.value, allRaises), multiplier.value);
  const expected = expectedCrit(tiers, multiplier.value);
  return { chance, multiplier, tiers, raised, boosted, critOnly, expected };
};
