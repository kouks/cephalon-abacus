import type { BuiltAttack } from '@/build/buildAttack';
import type { DotTrace } from '@/trace/hitTrace';

import type { StackDot } from './statuses';

type Inflicting = { readonly built: BuiltAttack; readonly dots: readonly DotTrace[] };

/**
 * What a proc of a status whose stacks tick together, or go off, carries onto its stack (BIBLE §8,
 * T-51): the hit's seed for it, in expected value over the crit tiers the hit can be of, the attack as
 * built for the part, and when it landed. None for a status whose procs tick on their own.
 */
export const stackDotOf = (
  status: string,
  { built, dots }: Inflicting,
  since: number,
): StackDot | undefined => {
  const dot = built.dots.get(status);
  if (dot?.ticksTogether !== true && dot?.fuse === undefined) return undefined;
  const tiers = new Map(
    dots.filter((dot) => dot.status === status).map((dot) => [dot.tier, dot] as const),
  );
  const seed = [...tiers.values()].reduce((sum, dot) => sum + dot.chance * dot.seed, 0);
  return { seed, built, since };
};
