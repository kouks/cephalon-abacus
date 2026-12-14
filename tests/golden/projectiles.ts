import type { Observed } from '@abacus/data/schema/goldenFixture';
import type { AttackMetrics } from '@abacus/engine';

import type { Comparison } from './comparison';

/**
 * How many projectiles each shot fired, against the multishot: a shot fires it rounded down or up
 * (BIBLE §6), so the count the engine allows nearest to the one seen.
 */
export const compareProjectiles = (
  { projectiles = [] }: Observed,
  { stats }: AttackMetrics,
): readonly Comparison[] => {
  const multishot = stats.multishot.value;
  const [fewest, most] = [Math.floor(multishot), Math.ceil(multishot)];
  return projectiles.map((observed, index) => ({
    what: `projectiles of shot ${String(index + 1)}`,
    observed,
    computed: Math.min(Math.max(observed, fewest), most),
    tolerance: 0,
    explain: () =>
      `A shot fires ${String(fewest)} or ${String(most)} at ${String(multishot)} multishot`,
  }));
};
