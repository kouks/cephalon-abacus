import type { Spread } from '@abacus/engine';

import { formatDamage } from '@/format/numbers';
import { runValueWords } from '@/graphs/runs';

type Each = Spread['each'][number];

const PICKS = ['fastest', 'median', 'slowest'] as const;

type Pick = (typeof PICKS)[number];

/** A run that killed is named by its time, one the enemy lived through by its damage. */
const LABELS: Readonly<Record<Pick, readonly [killed: string, lived: string]>> = {
  fastest: ['Fastest kill', 'Most damage'],
  median: ['Median', 'Median'],
  slowest: ['Slowest kill', 'Least damage'],
};

/** "Run 57", one up from its index. */
export const runName = (run: number) => `Run ${String(run + 1)}`;

const labelOf = (pick: Pick, each: Each | undefined) =>
  LABELS[pick][each?.timeToKill === undefined ? 1 : 0];

/** "Run 112 · 3,718 DPS", or "Run 88 · 10.34 s" for one that killed. */
const detailOf = (run: number, each: Each | undefined) => {
  if (each === undefined) return runName(run);
  const value =
    each.timeToKill === undefined
      ? runValueWords('dps', each.damage / each.lasted)
      : runValueWords('seconds', each.timeToKill);
  return `${runName(run)} · ${value}`;
};

/** The engine's three runs to analyze as cards, the one shown chosen, if it is one of them. */
export const pickerOf = (spread: Spread, run: number, onPick: (run: number) => void) =>
  ({
    label: 'Run to analyze',
    variant: 'cards',
    options: PICKS.map((pick) => {
      const index = spread.picks[pick];
      const each = spread.each[index];
      return { id: pick, label: labelOf(pick, each), detail: detailOf(index, each) };
    }),
    value: PICKS.find((pick) => spread.picks[pick] === run),
    onChange: (id: string) => {
      const pick = PICKS.find((each) => each === id);
      if (pick !== undefined) onPick(spread.picks[pick]);
    },
  }) as const;

/** Which run it is, for its header: "Median of 200 runs", or "Picked from 200 runs". */
export const pickWordsOf = (spread: Spread, run: number) => {
  const runs = `${formatDamage(spread.runs)} runs`;
  const pick = PICKS.find((each) => spread.picks[each] === run);
  return pick === undefined
    ? `Picked from ${runs}`
    : `${labelOf(pick, spread.each[run])} of ${runs}`;
};
