import type { Proc } from '@abacus/data/schema/status';

import type { AddedProcs, ProcContext } from './registry';

/** The stacks of a combined status the enemy must have (the wiki's Primary Debilitate page). */
const STACKS = 10;

/**
 * Primary Debilitate at max rank (BIBLE §13, ABA-291): a combined status that lands on an enemy with
 * 10 stacks of it also inflicts one of its base statuses, either at random, or the first (T-110).
 * shortcut: the hit seeds the status as its own procs, where the wiki's Extra Hit page has a
 * 0-damage extra hit whose DoT counts faction once more; settle it with T-110's ticks.
 */
export const debilitate = (
  { stacks, basesOf, assumptions }: ProcContext,
  procs: readonly Proc[],
): readonly AddedProcs[] =>
  procs.flatMap(({ status, count }) => {
    const bases = basesOf.get(status) ?? [];
    // shortcut: in expected value, 10 stacks are there as often as the stacks pass 9; exact when drawn.
    const there = Math.min(Math.max((stacks.get(status) ?? 0) - (STACKS - 1), 0), 1);
    if (bases.length === 0 || there === 0) return [];
    const among = assumptions.debilitatePicksAtRandom ? bases : bases.slice(0, 1);
    return [{ among, count: count * there }];
  });
