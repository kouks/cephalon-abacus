import type { DamageType } from '@abacus/data/schema/damageType';
import type { Op } from '@abacus/data/schema/effect';

import type { BucketTotal } from './aggregate';
import type { Contribution } from './types';

/**
 * How a step's parts apply to what went in (BIBLE §5): times one plus their sum (`stack`), times one
 * plus each (`each`), plus their sum (`add`), set to the highest (`set`), divided by `by` (`divide`,
 * a time), times their sum (`share`, a type's of the modded base), one over their sum (`invert`, a
 * holstered reload's rate) or one less the share left spent times `by` (`cost`). With no parts: held
 * at a cap or a floor, rounded to whole rounds, a headcrit's multiplier, or a reload cast away.
 */
export type StepHow =
  | 'stack'
  | 'each'
  | 'add'
  | 'set'
  | 'divide'
  | 'share'
  | 'invert'
  | 'cost'
  | 'atMost'
  | 'atLeast'
  | 'round'
  | 'headcrit'
  | 'cast';

/**
 * Why a part adds other than its module's value: a bow counts its fire rate bonuses twice; the
 * Phage's multishot bonuses multiply all its beams but one;
 * Condition Overload adds a share of its own; a physical bonus adds its type's share of it; Phoenix
 * Talons spreads over the physical types.
 */
export type Scaled = {
  readonly by: number;
  readonly why: 'bow' | 'beams' | 'overload' | 'share' | 'spread';
};

/** One thing a step applies, and what it adds as the step applies it. */
export type StepPart = {
  readonly value: number;
  /** The bonus. Absent: the attack's own, its share of a type. */
  readonly contribution?: Contribution;
  /** The damage type it is of, where it is one. */
  readonly type?: DamageType;
  /** Where its own share comes from, as it has no bonus: the weapon, or its Valence bonus. */
  readonly origin?: 'innate' | 'progenitor';
  readonly scaled?: Scaled;
};

/** One step of a stat on its way from its base to its value: how, from what, to what (ABA-582). */
export type StatStep = {
  readonly how: StepHow;
  /** What went in. */
  readonly from: number;
  /** What it came to. */
  readonly value: number;
  readonly parts: readonly StepPart[];
  /** What it divides by, or the share still spent: where its parts alone don't say. */
  readonly by?: number;
};

/** A bucket's contribution as a part, counted as its total counts it: a bow's fire rate twice. */
export const partIn =
  ({ scaled }: BucketTotal) =>
  (contribution: Contribution): StepPart =>
    contribution.bucket === scaled?.bucket
      ? {
          value: contribution.value * scaled.by,
          contribution,
          scaled: { by: scaled.by, why: scaled.why },
        }
      : { value: contribution.value, contribution };

type PartOf = (contribution: Contribution) => StepPart;

const APPLIED: readonly (readonly [StepHow, Op, (value: number, total: BucketTotal) => number])[] =
  [
    ['stack', 'STACKING_MULTIPLY', (value, { stacking }) => value * (1 + stacking)],
    ['each', 'MULTIPLY', (value, { multiply }) => value * multiply],
    ['add', 'ADD', (value, { add }) => value + add],
  ];

/** The value the steps end at: what went in, where there are none. */
export const endOf = (steps: readonly StatStep[], from: number): number =>
  steps.at(-1)?.value ?? from;

/** The step that holds a value at a cap or a floor, where it reached one. */
const heldAt = (value: number, limit: number, how: 'atMost' | 'atLeast'): readonly StatStep[] => {
  const held = how === 'atMost' ? Math.min(value, limit) : Math.max(value, limit);
  return held === value ? [] : [{ how, from: value, value: held, parts: [] }];
};

/** Steps that end at a floor where they would go under it: a stat below zero is zero. */
export const floored = (steps: readonly StatStep[], from: number, floor = 0) => [
  ...steps,
  ...heldAt(endOf(steps, from), floor, 'atLeast'),
];

/**
 * A bucket's steps from a value, as `aggregate` takes them, one op at a time and only those it has:
 * a highest override in place of the rest, then the cap. Each ends where `aggregate` does.
 */
export const bucketSteps = (
  total: BucketTotal,
  from: number,
  partOf: PartOf = partIn(total),
): readonly StatStep[] => {
  const partsOf = (op: Op) => total.contributions.filter((c) => c.op === op).map(partOf);
  const steps: StatStep[] = [];
  if (total.override !== undefined) {
    steps.push({ how: 'set', from, value: total.override, parts: partsOf('OVERRIDE') });
  } else {
    for (const [how, op, apply] of APPLIED) {
      const parts = partsOf(op);
      const before = endOf(steps, from);
      if (parts.length > 0) steps.push({ how, from: before, value: apply(before, total), parts });
    }
  }
  const { max } = total;
  return max === undefined ? steps : [...steps, ...heldAt(endOf(steps, from), max, 'atMost')];
};

/** Steps through totals one after the other, each from where the last ended. */
export const chainSteps = (totals: readonly BucketTotal[], from: number): readonly StatStep[] =>
  totals.reduce<readonly StatStep[]>(
    (steps, total) => [...steps, ...bucketSteps(total, endOf(steps, from))],
    [],
  );

/** Steps scaled to a share of what they took: a type's own amount through the base's bonuses. */
export const scaledSteps = (steps: readonly StatStep[], by: number): readonly StatStep[] =>
  steps.map((step) => {
    const isAbsolute = step.how === 'add' || step.how === 'set';
    return {
      ...step,
      from: step.from * by,
      value: step.value * by,
      parts: isAbsolute
        ? step.parts.map((part) => ({ ...part, value: part.value * by }))
        : step.parts,
    };
  });
