import type { Attack } from '@abacus/data/schema/attack';

import type { BucketTotals } from '@/build/totalBuckets';

import type { ModdedStat } from './moddedStat';
import { modStat, totalIn, whereAny } from './moddedStat';

/** An attack's reach with the build applied: stats it may not have, absent where it hasn't. */
export type Geometry = {
  readonly range?: ModdedStat;
  readonly projectileSpeed?: ModdedStat;
  /** Its radius: × the mods that multiply it, then + those in metres (Volatile Quick Return's). */
  readonly aoeRadius?: ModdedStat;
  /** A beam's radius around the last enemy it hits, which the same mods reach (BIBLE §18). */
  readonly beamRadius?: ModdedStat;
  /** The enemies a throw hits before it comes back (BIBLE §18). */
  readonly bounces?: ModdedStat;
  /** The share of its hits' elemental statuses that reach the enemies around: Melee Influence's. */
  readonly statusSpread?: ModdedStat;
  /** The share of its Cold statuses that do: Shivering Contagion's (ABA-641). */
  readonly coldSpread?: ModdedStat;
  /** The metres they reach (BIBLE §18). */
  readonly statusSpreadRadius?: ModdedStat;
};

/** A projectile with a range flies for a fixed time, so only speed takes it further (BIBLE §11). */
const rangeBucket = ({ shotType }: Attack) =>
  shotType === 'projectile' ? 'projectileSpeed' : 'range';

/** Stats the attack may not have: absent stays absent. */
export const modGeometry = (attack: Attack, totals: BucketTotals): Geometry => {
  const { range, projectileSpeed, aoe, beam, bounces } = attack;
  const spreading = ['statusSpread', 'statusSpread.cold'].flatMap((bucket) =>
    whereAny(totalIn(totals, bucket)),
  );
  const spreads = spreading.length > 0 ? 0 : undefined;
  const stats = [
    ['range', range, [rangeBucket(attack)]],
    ['projectileSpeed', projectileSpeed, ['projectileSpeed']],
    ['aoeRadius', aoe?.radius, ['aoeRadius', 'aoeRadiusFlat']],
    ['beamRadius', beam?.radius, ['aoeRadius', 'aoeRadiusFlat']],
    ['bounces', bounces, ['bounces']],
    ['statusSpread', spreads, ['statusSpread']],
    ['coldSpread', spreads, ['statusSpread.cold']],
    ['statusSpreadRadius', spreads, ['statusSpreadRadius']],
  ] as const;
  return Object.fromEntries(
    stats.flatMap(([stat, base, buckets]) =>
      base === undefined ? [] : [[stat, modStat(totals, base, buckets)]],
    ),
  );
};
