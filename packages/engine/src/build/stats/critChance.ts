import type { Attack } from '@abacus/data/schema/attack';

import type { BucketTotal } from '@/build/aggregate';
import { aggregate, joinTotals } from '@/build/aggregate';
import type { BucketTotals } from '@/build/totalBuckets';

import type { ModdedStat } from './moddedStat';
import { totalIn, whereAny } from './moddedStat';

export const canCrit = ({ flags }: Attack): boolean => flags?.includes('canCrit') === true;

/** A set crit chance ignores every other bonus (Crystallize). */
const setChance = (totals: readonly BucketTotal[]) => {
  const set = totals.flatMap(({ override }) => override ?? []);
  return set.length === 0 ? undefined : Math.max(...set);
};

/**
 * (base + base bonuses) × (1 + relative + per combo tier + on weak points) + flat (BIBLE §7). Below
 * zero it stays, as the arsenal shows it, so a flat bonus such as Weakened's adds to it (ABA-465);
 * `critTiers` rolls it as zero.
 */
export const modCritChance = (attack: Attack, all: BucketTotals): ModdedStat => {
  const base = attack.critChance;
  if (!canCrit(attack)) return { base, value: 0, totals: [] };
  const added = totalIn(all, 'base.critChance');
  const relative = totalIn(all, 'crit.chance');
  const combo = totalIn(all, 'crit.chanceCombo');
  const weakPoint = totalIn(all, 'crit.chanceWeakPoint');
  const flat = totalIn(all, 'crit.chanceFlat');

  const totals = [...whereAny(added), relative, combo, weakPoint, flat];
  const modded = aggregate(joinTotals(relative, combo, weakPoint), aggregate(added, base));
  const value = setChance(totals) ?? aggregate(flat, modded);
  return { base, value, totals };
};
