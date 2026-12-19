import { useId, useState } from 'react';

import type { SimulationResult, Spread } from '@abacus/engine';

import { formatShort, formatSeconds } from '@/format/numbers';
import { deathsIn } from '@/results/deaths';
import { killLabel } from '@/results/killTime';

import { notClearedOf, sizeOf } from '../groupRuns';
import { runName } from '../runPicks';
import { foldedWords, HISTOGRAM_LABELS, killedWords, runValuesOf, titleOf } from '../runsSummary';
import { runsTableOf, tablesOf } from '../runsTables';
import type { RunsSectionProps } from './RunsSection';

type Picking = { readonly run: number; readonly size: number | undefined };

/** The runs that didn't clear a group, apart from those measured by their time: any of them picks their middle one. */
const restOf = (spread: Spread, { run, size }: Picking, pick: (run: number) => void) => {
  const { runs, middle } = notClearedOf(spread);
  if (size === undefined || middle === undefined || spread.killed === 0) return {};
  return {
    rest: {
      label: `${String(runs.length)} not cleared`,
      count: runs.length,
      isSelected: runs.includes(run),
      onSelect: () => pick(middle),
    },
  };
};

/** The runs by what they are measured by, the run shown lit, a bar or row picking its run. */
const runsOf = (spread: Spread, picking: Picking, pick: (run: number) => void) => {
  const { run, size } = picking;
  const { unit, runs, values, dps } = runValuesOf(spread);
  const at = runs.indexOf(run);
  return {
    kind: 'runs' as const,
    histogram: {
      label: HISTOGRAM_LABELS[unit === 'seconds' && size !== undefined ? 'group' : unit],
      values,
      unit,
      ...(unit === 'seconds' && { dps }),
      ...restOf(spread, picking, pick),
      ...(at !== -1 && { selected: at }),
      selectedLabel: runName(run),
      onSelect: (index: number) => {
        const picked = runs[index];
        if (picked !== undefined) pick(picked);
      },
    },
    table: {
      ...runsTableOf(spread, size),
      selected: String(run),
      onSelect: (id: string) => pick(Number(id)),
    },
  };
};

/** How the one fight ended: its time to kill or clear, how long one enemy lived, or a group's dead. */
const endOf = ({ timeToKill, lasted, timeline: { group } }: SimulationResult) => {
  if (timeToKill !== undefined) {
    return { key: killLabel(group !== undefined), value: formatSeconds(timeToKill) };
  }
  if (group === undefined) return { key: 'Lived through', value: formatSeconds(lasted) };
  return { key: 'Killed', value: `${String(deathsIn(group))} of ${String(group.enemies.length)}` };
};

/** The one fight in expected value, in single numbers. */
const expectedOf = (fight: SimulationResult) => {
  const damage = fight.direct + fight.dot;
  return {
    kind: 'expected' as const,
    numbers: [
      { key: 'DPS', value: formatShort(damage / fight.lasted) },
      { key: 'Damage', value: formatShort(damage) },
      endOf(fight),
    ],
  };
};

const bodyOf = (props: RunsSectionProps, fight: SimulationResult) => {
  const { spread } = fight;
  const run = props.run ?? spread?.picks.median ?? 0;
  const runFight = props.runFight;
  return {
    runs:
      spread === undefined
        ? expectedOf(fight)
        : runsOf(spread, { run, size: sizeOf(fight) }, (next) => props.onPick?.(next)),
    tables: tablesOf(
      fight.summary,
      spread && { name: runName(run), ...(runFight && { summary: runFight.summary }) },
      props,
    ),
  };
};

/** Every run all told, folded to a line or open, and the run picked among them. */
export const useRunsSection = (props: RunsSectionProps) => {
  const { fight, scenario } = props;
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
    body: bodyOf(props, fight),
  };
};
