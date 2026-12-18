import { invariant } from '@abacus/data/assert';

import type { BucketTotal } from '@/build/aggregate';
import { aggregate, totalOf } from '@/build/aggregate';
import type { StatStep } from '@/build/steps';
import { bucketSteps, chainSteps } from '@/build/steps';
import type { BucketTotals } from '@/build/totalBuckets';

/** A stat before and after mods, the bucket totals that changed it, and how, step by step. */
export type ModdedStat = {
  readonly base: number;
  readonly value: number;
  readonly totals: readonly BucketTotal[];
  /** From its base to its value: the last step ends at its value (ABA-582). */
  readonly steps: readonly StatStep[];
};

/** A stat no bonus changes. */
export const unmodded = (value: number): ModdedStat => ({
  base: value,
  value,
  totals: [],
  steps: [],
});

export const totalIn = (totals: BucketTotals, bucket: string): BucketTotal => {
  const total = totals.get(bucket);
  invariant(total !== undefined, `buckets.json has no "${bucket}"`);
  return total;
};

/** The total of a family's member, which has none until something adds to it. */
export const memberTotal = (totals: BucketTotals, bucket: string): BucketTotal =>
  totals.get(bucket) ?? totalOf(bucket, [], {});

/** A total where anything adds to it, and none else: a base bonus shows only where it applies. */
export const whereAny = (total: BucketTotal): readonly BucketTotal[] =>
  total.contributions.length === 0 ? [] : [total];

/** A stat's bucket, after the one that adds to its base (an evolution's), where anything does. */
export const basedOn = (totals: BucketTotals, bucket: string): readonly string[] => [
  ...whereAny(totalIn(totals, `base.${bucket}`)).map((total) => total.bucket),
  bucket,
];

/** A stat run through its bucket, then through each of the others: flat bonuses come last. */
export const modStat = (
  totals: BucketTotals,
  base: number,
  buckets: readonly string[],
): ModdedStat => {
  const used = buckets.map((bucket) => totalIn(totals, bucket));
  return {
    base,
    value: used.reduce((value, total) => aggregate(total, value), base),
    totals: used,
    steps: chainSteps(used, base),
  };
};

/** A time: its base over the speed. Nothing finishes at a speed of zero or less. */
export const modTime = (base: number, speed: BucketTotal, minSpeed = 0): ModdedStat => {
  const factor = Math.max(aggregate(speed, 1), minSpeed);
  const value = base / factor;
  const parts = bucketSteps(speed, 1).flatMap((step) => step.parts);
  const steps =
    factor === 1 ? [] : [{ how: 'divide' as const, from: base, value, parts, by: factor }];
  return { base, value, totals: [speed], steps };
};
