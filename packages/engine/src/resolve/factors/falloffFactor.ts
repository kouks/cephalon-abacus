import type { Attack } from '@abacus/data/schema/attack';

import type { Assumptions } from '@/assumptions';
import { aggregate } from '@/build/aggregate';
import type { BuiltAttack } from '@/build/buildAttack';
import { basedDamage, overloadShare, ownProduct } from '@/build/composition/modBase';
import { totalIn, whereAny } from '@/build/stats/moddedStat';
import type { Factor } from '@/trace/hitTrace';

import { effectsOf, factor } from './factor';

type Falloff = NonNullable<Attack['falloff']>;

/**
 * All damage up to the start, and the least from the end on. Between them it drops in a straight
 * line that heads for nothing at the end, so it meets the least on the way (T-25, T-26).
 */
const shareAt = (
  distance: number,
  { start, end, minPct }: Falloff,
  { falloffHeadsForZero }: Assumptions,
) => {
  if (distance <= start) return 1;
  if (distance >= end) return minPct;
  const way = (distance - start) / (end - start);
  return falloffHeadsForZero ? Math.max(1 - way, minPct) : 1 - (1 - minPct) * way;
};

/**
 * Where Condition Overload's bonuses add to the damage mods, falloff leaves their part of the base
 * alone (the wiki's Condition Overload (Mechanic) page, BIBLE §5): of the share it takes away, only
 * the part the other mods made goes, times the multipliers of their own (ABA-543).
 */
const sparingOverload = (share: number, built: BuiltAttack): number => {
  const { attack, composition, totals, assumptions } = built;
  const { base, value } = composition.moddedBase;
  const isAdded = overloadShare(attack) > 0;
  if (!assumptions.gunCOSkipsFalloff || !isAdded || value === 0) return share;
  const others = aggregate(totalIn(totals, 'damage.base'), basedDamage(base, totals));
  return 1 - ((1 - share) * others * ownProduct(totals)) / value;
};

/**
 * What is left of the damage at a distance. Projectile speed stretches it (BIBLE §11), and so does
 * falloff distance: Overpressured Rounds' (ABA-642).
 */
export const falloffFactor = (built: BuiltAttack, distance: number): Factor => {
  const { attack, totals, assumptions } = built;
  if (attack.falloff === undefined) return factor('falloff', 1);
  const speed = totalIn(totals, 'projectileSpeed');
  const reach = whereAny(totalIn(totals, 'falloffDistance'));
  const stretch = reach.reduce((sofar, total) => aggregate(total, sofar), aggregate(speed, 1));
  const { start, end, minPct } = attack.falloff;
  const stretched = { start: start * stretch, end: end * stretch, minPct };
  const share = shareAt(distance, stretched, assumptions);
  const spared = sparingOverload(share, built);
  const overload = spared === share ? [] : [totalIn(totals, 'damage.conditionOverload')];
  return factor('falloff', spared, effectsOf([speed, ...reach, ...overload]));
};
