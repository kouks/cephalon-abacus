import type { Attack } from '@abacus/data/schema/attack';

import type { BucketTotal } from '@/build/aggregate';
import { aggregate, joinTotals } from '@/build/aggregate';
import type { StatStep } from '@/build/steps';
import { chainSteps, partIn } from '@/build/steps';
import type { BucketTotals } from '@/build/totalBuckets';

import type { ModdedStat } from './moddedStat';
import { totalIn, whereAny } from './moddedStat';

export const canCrit = ({ flags }: Attack): boolean => flags?.includes('canCrit') === true;

/** A set crit chance ignores every other bonus (Crystallize). */
const setChance = (totals: readonly BucketTotal[]) => {
  const set = totals.flatMap(({ override }) => override ?? []);
  return set.length === 0 ? undefined : Math.max(...set);
};

/** The one step of a set chance: what set it, in place of every other bonus. */
const setStep = (totals: readonly BucketTotal[], from: number, value: number): StatStep => ({
  how: 'set',
  from,
  value,
  parts: totals.flatMap((total) =>
    total.contributions.filter(({ op }) => op === 'OVERRIDE').map(partIn(total)),
  ),
});

/** A chance below the least a module lets it be is that least, after every bonus: Charm's 200%. */
const raised = (stat: ModdedStat, least: BucketTotal): ModdedStat => {
  const value = aggregate(least, 0);
  if (least.contributions.length === 0) return stat;
  const totals = [...stat.totals, least];
  if (stat.value >= value) return { ...stat, totals };
  const parts = least.contributions.map(partIn(least));
  const step = { how: 'set' as const, from: stat.value, value, parts };
  return { ...stat, value, totals, steps: [...stat.steps, step] };
};

/**
 * ((base + base bonuses) × (1 + relative + per combo tier + on weak points) + flat) × (1 + on
 * headshots) (BIBLE §7), and no less than `crit.chanceLeast`. Below zero it stays, as the arsenal
 * shows it, so a flat bonus such as Weakened's adds to it (ABA-465); `critTiers` rolls it as zero.
 */
export const modCritChance = (attack: Attack, all: BucketTotals): ModdedStat => {
  const base = attack.critChance;
  if (!canCrit(attack)) {
    return { base, value: 0, totals: [], steps: base === 0 ? [] : [setStep([], base, 0)] };
  }
  const added = totalIn(all, 'base.critChance');
  const relative = totalIn(all, 'crit.chance');
  const combo = totalIn(all, 'crit.chanceCombo');
  const weakPoint = totalIn(all, 'crit.chanceWeakPoint');
  const flat = totalIn(all, 'crit.chanceFlat');
  const headshot = totalIn(all, 'crit.chanceHeadshot');

  const totals = [...whereAny(added), relative, combo, weakPoint, flat, ...whereAny(headshot)];
  const joined = joinTotals(relative, combo, weakPoint);
  const modded = aggregate(joined, aggregate(added, base));
  const set = setChance(totals);
  const value = set ?? aggregate(headshot, aggregate(flat, modded));
  const steps =
    set === undefined
      ? chainSteps([added, joined, flat, headshot], base)
      : [setStep(totals, base, set)];
  return raised({ base, value, totals, steps }, totalIn(all, 'crit.chanceLeast'));
};
