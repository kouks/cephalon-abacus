import type { Proc } from '@abacus/data/schema/status';

import type { AddedProcs, ProcContext } from './registry';

/** The stacks it adds to each status on the enemy, at max rank (the wiki's Melee Afflictions page). */
const STACKS = 6;

/** What knocks an enemy down or flings it: a heavy attack's or a slam's forced status. */
const FLUNG: ReadonlySet<string> = new Set(['knockdown', 'ragdoll', 'lifted']);

/** How many stacks a status that flings the enemy brings: twice as many on Lifted, its page's bug. */
const stacksOn = (status: string, { assumptions }: ProcContext) =>
  status === 'lifted' && assumptions.afflictionsTwiceOnLifted ? 2 * STACKS : STACKS;

/**
 * Melee Afflictions at max rank (BIBLE §13, ABA-306): a melee hit that knocks the enemy down, ragdolls
 * or lifts it adds 6 stacks of each status on it, as the hit finds it. In expected value, as likely
 * as the hit flings it, and each status as likely as it is there.
 * shortcut: the added stacks deal as the hit's own procs would, where the game seeds a heavy slam's
 * from two other hits that come with it, which the engine lacks (T-119); ABA-560 models them.
 */
export const afflictions = (
  context: ProcContext,
  procs: readonly Proc[],
): readonly AddedProcs[] => {
  const added = Math.max(
    0,
    ...procs
      .filter(({ status }) => FLUNG.has(status))
      .map(({ status, count }) => Math.min(count, 1) * stacksOn(status, context)),
  );
  if (added === 0) return [];
  return [...context.stacks]
    .filter(([status, stacks]) => stacks > 0 && !FLUNG.has(status))
    .map(([status, stacks]) => ({ among: [status], count: added * Math.min(stacks, 1) }));
};
