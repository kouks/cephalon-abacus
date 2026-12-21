import type { BuiltAttack } from '@/build/buildAttack';
import { totalIn } from '@/build/stats/moddedStat';
import type { Factor } from '@/trace/hitTrace';

import { effectsOf, factor } from './factor';
import { sparingOverload } from './sparingOverload';

/**
 * A stance hit's multiplier (BIBLE §12), which a wave keeps only for its first metres: Exalted
 * Blade's 300% wave read 1,040 at 6 m and 340 at 7 m (T-86), 300% and 100% of the same line. Beside
 * other hits of its swing, Condition Overload's bonuses skip it: Orthos Prime's 200% hit read 4,844
 * with two status types on the enemy, not twice the 100% hit's 2,983 (T-104).
 */
export const stanceFactors = (built: BuiltAttack, distance: number): readonly Factor[] => {
  const { stance, attack, totals, assumptions } = built;
  if (stance === undefined) return [];
  const { stanceWithin = Number.POSITIVE_INFINITY } = attack;
  const multiplier = distance <= stanceWithin ? stance.multiplier : 1;
  const skips = stance.besideOthers === true && assumptions.overloadSkipsStance;
  const spared = skips ? sparingOverload(multiplier, built) : multiplier;
  const overload = spared === multiplier ? [] : [totalIn(totals, 'damage.conditionOverload')];
  return [factor('stance', spared, effectsOf(overload))];
};
