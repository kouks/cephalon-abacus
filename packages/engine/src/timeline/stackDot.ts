import type { BuiltAttack } from '@/build/buildAttack';
import type { Carried } from '@/hooks/registry';
import { dealtBy } from '@/resolve/hookHits';
import type { DotTrace } from '@/trace/hitTrace';

import type { StackDot, Statuses } from './statuses';

type Inflicting = { readonly built: BuiltAttack; readonly dots: readonly DotTrace[] };

/**
 * What a proc of a status that ticks, or goes off, carries onto its stack (BIBLE §8, T-51): the hit's
 * seed for one proc, in expected value over the crit tiers the hit can be of, the attack as built for
 * the part, and when it landed. Procs that tick on their own tick by their hit, and only Melee
 * Afflictions reads their stacks' (T-139). None for a status that doesn't tick.
 */
export const stackDotOf = (
  status: string,
  { built, dots }: Inflicting,
  since: number,
): StackDot | undefined => {
  if (!built.dots.has(status)) return undefined;
  const tiers = new Map(
    dots.filter((dot) => dot.status === status).map((dot) => [dot.tier, dot] as const),
  );
  const seed = [...tiers.values()].reduce(
    (sum, dot) => sum + (dot.chance * dot.seed) / dot.made.procs,
    0,
  );
  return { seed, built, since };
};

/** The mean of what the hits behind each status's live stacks dealt, of the stacks that carry it. */
export const carriedOn = (statuses: Statuses, at: number): ReadonlyMap<string, Carried> =>
  new Map(
    [...statuses].flatMap(([status, all]) => {
      const live = all.filter(({ endsAt }) => endsAt > at);
      const known = live.flatMap(({ amount, dot }) => (dot === undefined ? [] : [{ amount, dot }]));
      const stacks = known.reduce((sum, { amount }) => sum + amount, 0);
      const dealt = known.reduce(
        (sum, { amount, dot }) => sum + amount * dealtBy(dot.built, status, dot.seed),
        0,
      );
      return stacks > 0 ? [[status, { stacks, dealt: dealt / stacks }] as const] : [];
    }),
  );
