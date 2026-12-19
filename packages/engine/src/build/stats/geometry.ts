import type { Attack } from '@abacus/data/schema/attack';

import type { BucketTotals } from '@/build/totalBuckets';

import type { ModdedStat } from './moddedStat';
import { modStat } from './moddedStat';

/** An attack's reach with the build applied: stats it may not have, absent where it hasn't. */
export type Geometry = {
  readonly range?: ModdedStat;
  readonly projectileSpeed?: ModdedStat;
  /** Its radius: × the mods that multiply it, then + those in metres (Volatile Quick Return's). */
  readonly aoeRadius?: ModdedStat;
  /** The enemies a throw hits before it comes back (BIBLE §18). */
  readonly bounces?: ModdedStat;
};

/** A projectile with a range flies for a fixed time, so only speed takes it further (BIBLE §11). */
const rangeBucket = ({ shotType }: Attack) =>
  shotType === 'projectile' ? 'projectileSpeed' : 'range';

/** Stats the attack may not have: absent stays absent. */
export const modGeometry = (attack: Attack, totals: BucketTotals): Geometry => {
  const { range, projectileSpeed, aoe, bounces } = attack;
  const stats = [
    ['range', range, [rangeBucket(attack)]],
    ['projectileSpeed', projectileSpeed, ['projectileSpeed']],
    ['aoeRadius', aoe?.radius, ['aoeRadius', 'aoeRadiusFlat']],
    ['bounces', bounces, ['bounces']],
  ] as const;
  return Object.fromEntries(
    stats.flatMap(([stat, base, buckets]) =>
      base === undefined ? [] : [[stat, modStat(totals, base, buckets)]],
    ),
  );
};
