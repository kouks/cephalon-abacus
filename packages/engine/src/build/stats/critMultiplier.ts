import type { Attack } from '@abacus/data/schema/attack';

import type { Assumptions } from '@/assumptions';
import type { BucketTotal } from '@/build/aggregate';
import { aggregate } from '@/build/aggregate';
import type { StatStep } from '@/build/steps';
import { bucketSteps, endOf, floored, partIn } from '@/build/steps';
import type { BucketTotals } from '@/build/totalBuckets';

import { canCrit } from './critChance';
import type { ModdedStat } from './moddedStat';
import { totalIn, whereAny } from './moddedStat';

/** A crit multiplier, and what the body part multiplied it by: 2 for most headcrits, else 1. */
export type CritMultiplier = ModdedStat & { readonly headcrit: number };

type Rules = {
  readonly totals: BucketTotals;
  readonly assumptions: Assumptions;
  readonly headcrit?: number;
};

const MAX_BASE = 32;
const STEPS = 4095;

/** The game keeps a base crit multiplier in 12 bits: 4,095 steps up to 32 (BIBLE §7). */
export const quantizeCritMultiplier = (base: number): number =>
  (Math.round((Math.min(base, MAX_BASE) * STEPS) / MAX_BASE) * MAX_BASE) / STEPS;

/**
 * An attack that can't crit has 1x, which counts where a body part raises its tier anyway. Base
 * bonuses (an evolution's) join the base before it is quantized.
 */
const baseOf = (attack: Attack, added = 0) =>
  canCrit(attack) ? quantizeCritMultiplier(attack.critMultiplier + added) : 1;

type Terms = {
  readonly base: number;
  readonly modded: number;
  readonly flat: BucketTotal;
  readonly headcrit: number;
};

/** A headcrit multiplies the base alone, the modded multiplier, or its flat bonuses too. */
const withHeadcrit = ({ base, modded, flat, headcrit }: Terms, assumptions: Assumptions) => {
  if (!assumptions.headcritScalesModded) return aggregate(flat, modded + base * (headcrit - 1));
  if (!assumptions.headcritScalesFlat) return aggregate(flat, modded * headcrit);
  return aggregate(flat, modded) * headcrit;
};

/** The headcrit's step where it multiplies, as `withHeadcrit` takes it. */
const headcritStep = (from: number, value: number): readonly StatStep[] =>
  from === value ? [] : [{ how: 'headcrit', from, value, parts: [] }];

/** `withHeadcrit`'s steps from the modded multiplier: the headcrit and the flat bonuses, in its order. */
const headcritSteps = (terms: Terms, assumptions: Assumptions): readonly StatStep[] => {
  const { base, modded, flat, headcrit } = terms;
  if (!assumptions.headcritScalesModded || !assumptions.headcritScalesFlat) {
    const before = assumptions.headcritScalesModded
      ? modded * headcrit
      : modded + base * (headcrit - 1);
    return [...headcritStep(modded, before), ...bucketSteps(flat, before)];
  }
  const steps = bucketSteps(flat, modded);
  const end = endOf(steps, modded);
  return [...steps, ...headcritStep(end, end * headcrit)];
};

/** Base bonuses (an evolution's) join the base before it is quantized: one step to that base. */
const addedStep = (attack: Attack, added: BucketTotal, based: number): readonly StatStep[] =>
  added.contributions.length === 0
    ? []
    : [
        {
          how: 'add',
          from: baseOf(attack),
          value: based,
          parts: added.contributions.map(partIn(added)),
        },
      ];

/** (quantized (base + base bonuses) × (1 + relative) + flat) × headcrit × final (BIBLE §7). */
export const modCritMultiplier = (
  attack: Attack,
  { totals, assumptions, headcrit = 1 }: Rules,
): CritMultiplier => {
  const added = totalIn(totals, 'base.critMultiplier');
  const based = baseOf(attack, aggregate(added, 0));
  const relative = totalIn(totals, 'crit.damage');
  const flat = totalIn(totals, 'crit.damageFlat');
  const final = totalIn(totals, 'crit.damageFinal');
  const terms = { base: based, modded: aggregate(relative, based), flat, headcrit };
  const steps = [
    ...addedStep(attack, added, based),
    ...bucketSteps(relative, based),
    ...headcritSteps(terms, assumptions),
  ];
  return {
    base: baseOf(attack),
    value: Math.max(aggregate(final, withHeadcrit(terms, assumptions)), 0),
    totals: [...whereAny(added), relative, flat, final],
    steps: floored([...steps, ...bucketSteps(final, endOf(steps, based))], based),
    headcrit,
  };
};
