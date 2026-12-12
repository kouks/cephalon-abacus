import type { Proc } from '@abacus/data/schema/status';

import type { AddedProcs, ProcContext } from './registry';

/** The stacks of a combined status the enemy must have (the wiki's Primary Debilitate page). */
const STACKS = 10;

/**
 * Primary Debilitate at max rank (BIBLE §13, ABA-291): a combined status that lands on an enemy with
 * 10 stacks of it also inflicts one of its base statuses, either at random, or the first (T-110),
 * on a 0-damage extra hit whose DoTs count faction three times (the wiki's Extra Hit page; T-110's
 * ticks with Primed Bane of Corrupted, ABA-320).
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
    return [{ among, count: count * there, onExtraHit: true }];
  });
