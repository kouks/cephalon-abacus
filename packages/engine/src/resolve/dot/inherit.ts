import type { BuiltAttack } from '@/build/buildAttack';
import type { DotRule } from '@/build/dotRules';
import type { Target } from '@/resolve/target';

import { statusDamageFactor } from './statusDamage';
import { bonusesOf } from './tick';

type Built = Pick<BuiltAttack, 'procTotals' | 'assumptions'>;

/** Below this, the two rules give the same seed but for rounding. */
const SAME = 1e-12;

/**
 * What a stack's seed is multiplied by as it joins a pulse that ticks with its first stack's
 * bonuses: its own status damage over the first's, and its own element and faction too unless
 * `pulseTakesFirstBonuses` (the wiki's "Heat inherit", T-13), read only where the two rules differ.
 */
export const joinRatio = (
  stack: Built,
  first: Built,
  { dot, target }: { readonly dot: DotRule; readonly target: Target },
) => {
  const ratio = (bonuses: (built: Built) => number) => {
    const its = bonuses(first);
    return its > 0 ? bonuses(stack) / its : 1;
  };
  const firsts = ratio(({ procTotals }) => statusDamageFactor(procTotals, dot).value);
  const own = ratio(({ procTotals }) => bonusesOf(dot, { procTotals, target }));
  if (Math.abs(own - firsts) <= SAME * Math.abs(firsts)) return firsts;
  return first.assumptions.pulseTakesFirstBonuses ? firsts : own;
};
