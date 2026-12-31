import type { Observed, Tolerance } from '@abacus/data/schema/goldenFixture';
import type { AttackMetrics } from '@abacus/engine';

import type { Comparison } from './comparison';

/**
 * Every tick of a status that a hit and its extra hits inflict, as the one number a Harmony's heavy
 * attack shows (BIBLE §14, T-140).
 */
export const compareAtOnce = (
  { atOnce }: Observed,
  { shots }: AttackMetrics,
  { atOnce: share = 0 }: Tolerance,
): readonly Comparison[] => {
  if (atOnce === undefined) return [];
  const { status, shown } = atOnce;
  const [first] = shots[0]?.shot.hits ?? [];
  const hits = first === undefined ? [] : [first.hit, ...first.extras.map(({ hit }) => hit)];
  const dots = hits.flatMap(({ trace }) =>
    trace.dots.filter((dot) => dot.status === status && dot.atOnce === true),
  );
  const computed = dots.reduce(
    (sum, { count, chance, damage, times }) => sum + count * chance * damage * times.length,
    0,
  );
  const explain = () =>
    dots.map(({ damage, times }) => `${times.length} ticks of ${damage}`).join('\n');
  const what = `every ${status} tick at once`;
  return [{ what, observed: shown, computed, tolerance: shown * share, explain }];
};
