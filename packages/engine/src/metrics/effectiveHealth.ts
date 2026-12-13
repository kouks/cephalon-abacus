import type { EnemyStats } from '@/enemy/scaleEnemy';
import { armorShare } from '@/resolve/defence';
import { takenByAll } from '@/resolve/factors/reductionFactor';
import type { HitTrace } from '@/trace/hitTrace';

/** What the enemy takes less or more of as the headline's first hit meets it: modifiers, wards, its own. */
const reductionOf = (trace: readonly HitTrace[]) => takenByAll(trace[0]?.factors ?? []);

/**
 * Effective health (BIBLE §10): the damage of a type its armor reduces that kills the enemy from
 * full. Its health over what its armor at its level and the reduction leave, then its shields and
 * Overguard, which armor doesn't reach, over the reduction alone. Statuses, strips and faction
 * weaknesses are left out. Infinite where it takes no damage.
 */
export const effectiveHealth = (
  { health, shield, overguard, armor }: EnemyStats,
  trace: readonly HitTrace[],
): number => {
  const raw = health.value / armorShare(armor.value) + shield.value + overguard.value;
  return raw / reductionOf(trace);
};
