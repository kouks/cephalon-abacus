import type { Spread } from '@abacus/engine';

import { formatDamage } from '@/format/numbers';
import { runValueWords } from '@/graphs/runs';

type Each = Spread['each'][number];

const PICKS = ['fastest', 'median', 'slowest'] as const;

type Pick = (typeof PICKS)[number];

type Labels = Readonly<Record<Pick, readonly [killed: string, lived: string]>>;

/** A run that killed is named by its time, one the enemy lived through by its damage. */
const LABELS: Labels = {
  fastest: ['Fastest kill', 'Most damage'],
  median: ['Median', 'Median'],
  slowest: ['Slowest kill', 'Least damage'],
};

/** A run that cleared a group is named by its time, one that didn't by its dead (ABA-598). */
const GROUP_LABELS: Labels = {
  fastest: ['Fastest clear', 'Most killed'],
  median: ['Median', 'Median'],
  slowest: ['Slowest clear', 'Fewest killed'],
};

/** "Run 57", one up from its index. */
export const runName = (run: number) => `Run ${String(run + 1)}`;

const labelOf = (pick: Pick, each: Each | undefined) =>
  (each?.died === undefined ? LABELS : GROUP_LABELS)[pick][each?.timeToKill === undefined ? 1 : 0];

/** What a run that killed or cleared is told by, and one that didn't: "10.34 s", "3,718 DPS", "16 of 18". */
const valueOf = ({ timeToKill, died, damage, lasted }: Each, size = 0) => {
  if (timeToKill !== undefined) return runValueWords('seconds', timeToKill);
  return died === undefined
    ? runValueWords('dps', damage / lasted)
    : `${String(died)} of ${String(size)}`;
};

/** "Run 112 · 3,718 DPS", "Run 88 · 10.34 s" for one that killed, or "Run 88 · 16 of 18" of a group. */
const detailOf = (run: number, each: Each | undefined, size?: number) =>
  each === undefined ? runName(run) : `${runName(run)} · ${valueOf(each, size)}`;

type Picking = {
  readonly run: number;
  /** How many enemies a battle group has. */
  readonly size?: number | undefined;
  readonly onPick: (run: number) => void;
};

/** The engine's three runs to analyze as cards, the one shown chosen, if it is one of them. */
export const pickerOf = (spread: Spread, { run, size, onPick }: Picking) =>
  ({
    label: 'Run to analyze',
    variant: 'cards',
    options: PICKS.map((pick) => {
      const index = spread.picks[pick];
      const each = spread.each[index];
      return { id: pick, label: labelOf(pick, each), detail: detailOf(index, each, size) };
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
