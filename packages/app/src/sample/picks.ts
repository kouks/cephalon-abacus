import type { Library } from '@abacus/data/load/library';
import type { SimulationResult } from '@abacus/engine';

import { namesIn } from '@/format/names';
import { sentenceOf } from '@/format/warnings';
import type { Range } from '@/graphs/time';

import { binsOf } from './bars';
import { pelletsOf, whereOf } from './shot';
import { type Shot, shotsOf } from './shots';
import { shotSummaryOf } from './shotSummary';

/** The bar picked on a graph, and the shot opened from it, if it has one. */
export type Picked = { readonly graph: string; readonly bar: string; readonly shot?: number };

const EPSILON = 1e-9;

/** The bar of the window a moment falls in: the last that starts by then, if the window has it. */
const barAt = (fight: SimulationResult, window: Range | undefined, t: number) => {
  const bins = binsOf(fight, window);
  const bin = bins.findLast(({ t: from }) => t >= from - EPSILON);
  return bin !== undefined && t <= bin.until + EPSILON ? `bar-${String(bin.index)}` : undefined;
};

type Picking = {
  readonly fight: SimulationResult;
  readonly library: Library;
  readonly window: Range | undefined;
  readonly picked: Picked | undefined;
  readonly onPick: (picked: Picked | undefined) => void;
};

/** A step to the shot before or after: its name, or why there is none. */
const stepTo = (shot: Shot | undefined, open: (shot: Shot) => void, edge: 'first' | 'last') =>
  shot === undefined
    ? {
        label: edge === 'first' ? 'Previous shot' : 'Next shot',
        disabledReason: `This is the run’s ${edge} shot`,
      }
    : { label: `Shot ${String(shot.number)}`, onPress: () => open(shot) };

/** The shot opened, as its panel shows it, with the way to the shots either side and to close it. */
const panelOf = ({ fight, library, window, onPick }: Picking, graph: string, number: number) => {
  const shots = shotsOf(fight.trace);
  const shot = shots[number - 1];
  if (shot === undefined) return undefined;
  const open = (other: Shot) =>
    onPick({ graph, bar: barAt(fight, window, other.t) ?? '', shot: other.number });
  const extras = fight.trace.filter(({ t, extraOf }) => extraOf && Math.abs(t - shot.t) < EPSILON);
  const nameOf = namesIn(library);
  const summary = shotSummaryOf(shot, library);
  return {
    title: `Shot ${String(number)}`,
    where: whereOf(fight, shot),
    previous: stepTo(shots[number - 2], open, 'first'),
    next: stepTo(shots[number], open, 'last'),
    onClose: () => onPick(undefined),
    pellets: pelletsOf(shot, library),
    summary,
    breakdown: {
      pellets: shot.hits,
      extras,
      nameOf,
      summary,
      warnings: fight.warnings.map((warning) => sentenceOf(warning, nameOf)),
    },
  };
};

/** The shot open on a graph, if one is. */
const openOn = (picked: Picked | undefined, graph: string) =>
  picked?.graph === graph ? picked.shot : undefined;

/** For a graph: the bar it outlines, what picking a bar does, and the shot it has open. */
export const picksOf = (picking: Picking) => {
  const { fight, window, picked, onPick } = picking;
  const shots = shotsOf(fight.trace);
  return (graph: string) => {
    const number = openOn(picked, graph);
    const shot = number === undefined ? undefined : shots[number - 1];
    const selected = shot === undefined ? picked?.bar : barAt(fight, window, shot.t);
    return {
      ...(picked?.graph === graph && selected !== undefined && { selected }),
      onSelect: (bar: string) => {
        const first = shots.find(({ t }) => barAt(fight, window, t) === bar);
        onPick({ graph, bar, ...(first && { shot: first.number }) });
      },
      panel: number === undefined ? undefined : panelOf(picking, graph, number),
    };
  };
};
