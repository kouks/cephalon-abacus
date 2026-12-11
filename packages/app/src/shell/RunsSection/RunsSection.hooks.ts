import { useState } from 'react';

import type { Library } from '@abacus/data/load/library';
import type { SimulationResult, Spread } from '@abacus/engine';

import { formatDamage, formatSeconds } from '@/format/numbers';

import {
  critSharesOf,
  dpsOf,
  killedWords,
  sourceSharesOf,
  titleOf,
  uptimeRowsOf,
} from '../runsSummary';
import type { RunsSectionProps } from './RunsSection';

const PICKS = [
  { id: 'fastest', label: 'Fastest' },
  { id: 'median', label: 'Median' },
  { id: 'slowest', label: 'Slowest' },
] as const;

/** A run picked, for the fight it is of: a new fight goes back to its median. */
type Picked = { readonly fight: SimulationResult; readonly run: number };

const runWords = (spread: Spread, run: number) => {
  const each = spread.each[run];
  if (each === undefined) return '';
  const end =
    each.timeToKill === undefined ? 'lived' : `killed in ${formatSeconds(each.timeToKill)}`;
  return `Run ${String(run + 1)}: ${end} · ${formatDamage(each.damage / each.lasted)} DPS`;
};

/** The runs by time to kill, those that killed, and which of them is picked. */
const histogramOf = (spread: Spread, run: number, pick: (run: number) => void) => {
  const killers = spread.each.flatMap(({ timeToKill }, index) =>
    timeToKill === undefined ? [] : [index],
  );
  if (killers.length === 0) return undefined;
  const at = killers.indexOf(run);
  return {
    label: 'Runs by time to kill',
    times: killers.map((index) => spread.each[index]?.timeToKill ?? 0),
    ...(at === -1 ? {} : { selected: at }),
    onSelect: (bar: number) => {
      const picked = killers[bar];
      if (picked !== undefined) pick(picked);
    },
  };
};

/** Fastest, median, slowest, and the run picked from the histogram where it is none of them. */
const pickerOf = (spread: Spread, run: number, pick: (run: number) => void) => {
  const named = PICKS.find(({ id }) => spread.picks[id] === run);
  const options =
    named === undefined ? [...PICKS, { id: 'run', label: `Run ${String(run + 1)}` }] : PICKS;
  return {
    label: 'Run to analyze',
    options,
    value: named?.id ?? 'run',
    onChange: (id: string) => {
      const found = PICKS.find((each) => each.id === id);
      if (found !== undefined) pick(spread.picks[found.id]);
    },
  };
};

type Histogram = ReturnType<typeof histogramOf>;

/** The columns: the runs by time to kill where some killed, the lines under it, and the sums. */
const bodyOf = (
  fight: SimulationResult,
  library: Library,
  time: { histogram?: Histogram; notes: readonly string[] },
) => ({
  ...(time.histogram === undefined ? {} : { histogram: time.histogram }),
  notes: time.notes,
  dps: dpsOf(fight),
  sources: sourceSharesOf(fight.summary, library),
  crits: critSharesOf(fight.summary),
  uptime: uptimeRowsOf(fight.summary, library),
});

/** The fight's runs all told, and the run picked to analyze. */
export const useRunsSection = ({ fight, library, scenario }: RunsSectionProps) => {
  const [picked, setPicked] = useState<Picked>();
  if (fight === undefined) return { title: 'Runs' };
  const { spread } = fight;
  const killed = killedWords(fight, scenario.duration);
  if (spread === undefined) {
    return {
      title: titleOf(fight),
      summary: killed,
      body: bodyOf(fight, library, { notes: [killed] }),
    };
  }
  const run = picked?.fight === fight ? picked.run : spread.picks.median;
  const pick = (next: number) => setPicked({ fight, run: next });
  const histogram = histogramOf(spread, run, pick);
  const notes = [...(histogram === undefined ? ['No run killed it.'] : []), runWords(spread, run)];
  return {
    title: titleOf(fight),
    summary: killed,
    body: bodyOf(fight, library, { ...(histogram === undefined ? {} : { histogram }), notes }),
    picker: pickerOf(spread, run, pick),
  };
};
