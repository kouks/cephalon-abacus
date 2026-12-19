import type { Kept } from '@/timeline/record';
import type { Statuses } from '@/timeline/statuses';

import { type Step, stepped } from './steps';

/** One status's stacks on an enemy, by its id: shares in expected value. */
export type StatusSteps = { readonly status: string; readonly steps: readonly Step[] };

type Reading = {
  readonly read: (each: Kept) => Statuses;
  readonly key: string;
  readonly lasted: number;
};

/**
 * One status's or switch's stacks: at the start of each stretch, and each time a stack ends in it,
 * as no event marks that.
 */
export const stacksSteps = (kept: readonly Kept[], { read, key, lasted }: Reading) => {
  const steps: Step[] = [];
  kept.forEach((each, index) => {
    const until = Math.min(kept[index + 1]?.at ?? lasted, lasted);
    if (until <= each.at) return;
    const stacks = read(each).get(key) ?? [];
    const ends = stacks.map(({ endsAt }) => endsAt).filter((end) => end > each.at && end < until);
    for (const t of [each.at, ...new Set(ends)].sort((one, other) => one - other)) {
      const live = stacks.filter(({ endsAt }) => endsAt > t);
      stepped(
        steps,
        t,
        live.reduce((sum, { amount }) => sum + amount, 0),
      );
    }
  });
  return steps;
};

export const keysOf = (kept: readonly Kept[], read: (each: Kept) => Statuses) => [
  ...new Set(kept.flatMap((each) => [...read(each).keys()])),
];

const statusesIn = ({ statuses }: Kept) => statuses;

/** Each status's stacks on an enemy, until its fight ended. */
export const statusStepsOf = (kept: readonly Kept[], lasted: number): readonly StatusSteps[] =>
  keysOf(kept, statusesIn).map((status) => ({
    status,
    steps: stacksSteps(kept, { read: statusesIn, key: status, lasted }),
  }));
