import { useState } from 'react';

import { runName } from '@/shell/runPicks';
import { HISTOGRAM_LABELS, runValuesOf } from '@/shell/runsSummary';

import type { RunsShowcaseProps } from './RunsShowcase';

/** The histogram of the runs, its median picked to start, and any bar picking its own. */
export const useRunsShowcase = ({ runs }: RunsShowcaseProps) => {
  const [picked, setPicked] = useState<number>();
  const spread = runs?.spread;
  if (spread === undefined) return undefined;
  const { unit, runs: order, values, dps } = runValuesOf(spread);
  const run = picked ?? spread.picks.median;
  const at = order.indexOf(run);
  return {
    label: HISTOGRAM_LABELS[unit],
    values,
    unit,
    ...(unit === 'seconds' && { dps }),
    ...(at !== -1 && { selected: at, selectedLabel: runName(run) }),
    onSelect: (index: number) => {
      setPicked(order[index]);
    },
  };
};
