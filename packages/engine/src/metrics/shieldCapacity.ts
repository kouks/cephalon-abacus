import { findBucket } from '@abacus/data/load/findBucket';
import type { Library } from '@abacus/data/load/library';

import { aggregate, totalOf } from '@/build/aggregate';
import type { Selection } from '@/build/selectEffects';
import { contributionsTo } from '@/build/totalBuckets';
import type { Collected } from '@/build/types';
import type { EnemyStats, ScalingTerm } from '@/enemy/scaleEnemy';
import { roundingOf, toWhole } from '@/enemy/whole';

/** What the build takes off the enemy's shield capacity: Shield Disruption (BIBLE §10). */
export const SHIELD_CAPACITY = 'enemy.shield-capacity';

/** The enemy has one shield for every attack, so no attack's tags pick what cuts it. */
const EVERY_ATTACK: Selection = { scope: 'direct', attackTags: new Set() };

const capacityOf = (collected: Collected, library: Library) => {
  const cuts = contributionsTo(collected, library, { selection: EVERY_ATTACK }).filter(
    ({ bucket }) => bucket === SHIELD_CAPACITY,
  );
  const bucket = findBucket(SHIELD_CAPACITY, library) ?? {};
  return cuts.length === 0 ? undefined : totalOf(SHIELD_CAPACITY, cuts, bucket);
};

/**
 * The enemy's stats with the build's cut off its shield capacity: from the shield the game has kept
 * whole, then kept whole again, as T-124 read 6,566 of a Crewman's 8,007. Copies add up: 4 × 18%
 * is 72% [W].
 */
export const cutShield = (
  stats: EnemyStats | undefined,
  collected: Collected,
  library: Library,
): EnemyStats | undefined => {
  const total = capacityOf(collected, library);
  if (stats === undefined || total === undefined || stats.shield.value === 0) return stats;
  const { shield } = stats;
  const capacity = Math.max(aggregate(total, shield.value), 0);
  const value = toWhole(capacity, roundingOf('shield', library));
  const terms: ScalingTerm[] = [...shield.terms, { name: 'capacity', value: capacity }];
  if (value !== capacity) terms.push({ name: 'whole', value });
  const fraction = value === capacity ? {} : { fraction: capacity };
  return { ...stats, shield: { value, terms, ...fraction } };
};
