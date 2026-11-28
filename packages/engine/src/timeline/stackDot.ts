import type { BuiltAttack } from '@/build/buildAttack';
import type { DotTrace } from '@/trace/hitTrace';

import type { StackDot } from './statuses';

type Inflicting = { readonly built: BuiltAttack; readonly dots: readonly DotTrace[] };

/**
 * What a proc of a status whose stacks tick together carries onto its stack (BIBLE §8, T-51): the
 * hit's seed for it, in expected value over the crit tiers the hit can be of, the tier if only one
 * can happen, and the attack as built for the part. None for a status whose procs tick on their own.
 */
export const stackDotOf = (status: string, { built, dots }: Inflicting): StackDot | undefined => {
  if (built.dots.get(status)?.ticksTogether !== true) return undefined;
  const tiers = new Map(
    dots
      .filter((dot) => dot.status === status && dot.chance > 0)
      .map((dot) => [dot.tier, dot] as const),
  );
  const seed = [...tiers.values()].reduce((sum, dot) => sum + dot.chance * dot.seed, 0);
  const [only] = tiers.size === 1 ? tiers.keys() : [];
  return { seed, built, ...(only === undefined ? {} : { tier: only }) };
};
