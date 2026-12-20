import type { Module } from '@abacus/data/schema/module';

import { linesAt, triggersApart } from '../cardLines';
import { marksOf } from '../cards';

/** Its rank's pips, and its text at its rank, what sets it off apart from what it does. */
export const useArcaneFace = (mod: Module, rank: number) => {
  const most = mod.rank?.max ?? 0;
  return {
    pips: marksOf(most, rank),
    rankLabel: `Rank ${String(rank)} of ${String(most)}`,
    lines: triggersApart(linesAt(mod, rank)),
  };
};
