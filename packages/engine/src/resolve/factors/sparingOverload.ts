import { aggregate } from '@/build/aggregate';
import type { BuiltAttack } from '@/build/buildAttack';
import { basedDamage, overloadShare, ownProduct } from '@/build/composition/modBase';
import { totalIn } from '@/build/stats/moddedStat';

/**
 * A multiplier Condition Overload's bonuses skip where they add to the damage mods (the wiki's
 * Condition Overload (Mechanic) page, BIBLE §5), as one of the whole base: it changes only the part
 * the other mods made, times the multipliers of their own (ABA-543).
 */
export const sparingOverload = (multiplier: number, built: BuiltAttack): number => {
  const { attack, composition, totals } = built;
  const { base, value } = composition.moddedBase;
  if (overloadShare(attack) === 0 || value === 0) return multiplier;
  const others = aggregate(totalIn(totals, 'damage.base'), basedDamage(base, totals));
  return 1 - ((1 - multiplier) * others * ownProduct(totals)) / value;
};
