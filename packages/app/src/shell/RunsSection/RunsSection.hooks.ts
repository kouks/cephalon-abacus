import { useId, useState } from 'react';

import type { Library } from '@abacus/data/load/library';
import type { SimulationResult, Spread } from '@abacus/engine';

import { formatDamage, formatSeconds } from '@/format/numbers';

import { runName } from '../runPicks';
import { foldedWords, killedWords, runValuesOf, titleOf } from '../runsSummary';
import { runsTableOf, tablesOf } from '../runsTables';
import type { RunsSectionProps } from './RunsSection';

const LABELS = { seconds: 'Runs by time to kill, fastest first', dps: 'Runs by DPS, best first' };

/** The runs by what they are measured by, the run shown lit, a bar or row picking its run. */
const runsOf = (spread: Spread, run: number, pick: (run: number) => void) => {
  const { unit, runs, values, dps } = runValuesOf(spread);
  const at = runs.indexOf(run);
  return {
    kind: 'runs' as const,
    histogram: {
      label: LABELS[unit],
      values,
      unit,
      ...(unit === 'seconds' && { dps }),
      ...(at !== -1 && { selected: at, selectedLabel: runName(run) }),
      onSelect: (index: number) => {
        const picked = runs[index];
        if (picked !== undefined) pick(picked);
      },
    },
    table: {
      ...runsTableOf(spread),
      selected: String(run),
      onSelect: (id: string) => pick(Number(id)),
    },
  };
};

/** The one fight in expected value, in single numbers. */
const expectedOf = ({ direct, dot, lasted, timeToKill }: SimulationResult) => ({
  kind: 'expected' as const,
  numbers: [
    { key: 'DPS', value: formatDamage((direct + dot) / lasted) },
    { key: 'Damage', value: formatDamage(direct + dot) },
    timeToKill === undefined
      ? { key: 'Lived through', value: formatSeconds(lasted) }
      : { key: 'Time to kill', value: formatSeconds(timeToKill) },
  ],
});

const bodyOf = (props: RunsSectionProps, fight: SimulationResult, library: Library) => {
  const { spread } = fight;
  const run = props.run ?? spread?.picks.median ?? 0;
  const runFight = props.runFight;
  return {
    runs:
      spread === undefined
        ? expectedOf(fight)
        : runsOf(spread, run, (next) => props.onPick?.(next)),
    tables: tablesOf(
      fight.summary,
      library,
      spread && { name: runName(run), ...(runFight && { summary: runFight.summary }) },
    ),
  };
};

/** Every run all told, folded to a line or open, and the run picked among them. */
export const useRunsSection = (props: RunsSectionProps) => {
  const { fight, library, scenario } = props;
  const [isOpen, setOpen] = useState(true);
  const fold = {
    isOpen,
    headingId: useId(),
    toggleLabel: isOpen ? 'Hide runs' : 'Show runs',
    handleToggle: () => setOpen(!isOpen),
  };
  if (fight === undefined) return { ...fold, title: 'Runs', summary: undefined, body: undefined };
  return {
    ...fold,
    title: titleOf(fight),
    summary: isOpen ? killedWords(fight, scenario.duration) : foldedWords(fight, scenario.duration),
    body: bodyOf(props, fight, library),
  };
};
