import type { Attack } from '@abacus/data/schema/attack';

import type { Assumptions } from '@/assumptions';
import { aggregate } from '@/build/aggregate';
import type { BuiltAttack } from '@/build/buildAttack';
import { totalIn, whereAny } from '@/build/stats/moddedStat';
import type { Factor } from '@/trace/hitTrace';

import { effectsOf, factor } from './factor';
import { sparingOverload } from './sparingOverload';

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
  const spared = assumptions.gunCOSkipsFalloff ? sparingOverload(share, built) : share;
  const overload = spared === share ? [] : [totalIn(totals, 'damage.conditionOverload')];
  return factor('falloff', spared, effectsOf([speed, ...reach, ...overload]));
};
