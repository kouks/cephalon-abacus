import type { Library } from '@abacus/data/load/library';
import type { SimulationResult } from '@abacus/engine';

import { type AttackWords, capitalised } from '@/format/attackWords';
import { namesIn } from '@/format/names';
import { sentenceOf } from '@/format/warnings';
import type { Range } from '@/graphs/time';
import { defined } from '@/ui/props';

import { binsOf } from './bars';
import { pelletsOf, whereOf } from './shot';
import { isInBar, type Shot, shotsOf } from './shots';
import { shotSummaryOf } from './shotSummary';

/** The bar picked on a graph, and the shot opened from it, if it has one. */
export type Picked = { readonly graph: string; readonly bar: string; readonly shot?: number };

const EPSILON = 1e-9;

/** The bar of the window a moment falls in, if one has it. */
const barsIn = (fight: SimulationResult, window: Range | undefined) => {
  const bins = binsOf(fight, window);
  return (t: number) => {
    const bin = bins.find((each) => isInBar(t, each, fight));
    return bin && `bar-${String(bin.index)}`;
  };
};

/** "1 of 3 in this bar", where the shot's bar holds more than one (ABA-308). */
const placeOf = (shot: Shot, shots: readonly Shot[], barAt: ReturnType<typeof barsIn>) => {
  const bar = barAt(shot.t);
  const inBar = bar === undefined ? [] : shots.filter(({ t }) => barAt(t) === bar);
  if (inBar.length < 2) return undefined;
  return `${String(inBar.indexOf(shot) + 1)} of ${String(inBar.length)} in this bar`;
};

type Picking = {
  readonly fight: SimulationResult;
  readonly library: Library;
  /** The weapon's words for its shots and pellets: a melee weapon's swings and hits. */
  readonly words: AttackWords;
  readonly window: Range | undefined;
  readonly picked: Picked | undefined;
  readonly onPick: (picked: Picked | undefined) => void;
};

type Stepping = { readonly open: (shot: Shot) => void; readonly words: AttackWords };

/** A step to the shot before or after: its name, or why there is none. */
const stepTo = (shot: Shot | undefined, edge: 'first' | 'last', { open, words }: Stepping) =>
  shot === undefined
    ? {
        label: `${edge === 'first' ? 'Previous' : 'Next'} ${words.shot}`,
        disabledReason: `This is the run’s ${edge} ${words.shot}`,
      }
    : { label: `${capitalised(words.shot)} ${String(shot.number)}`, onPress: () => open(shot) };

/** The shot opened, as its panel shows it, with the way to the shots either side and to close it. */
const panelOf = (
  { fight, library, words, window, onPick }: Picking,
  graph: string,
  number: number,
) => {
  const shots = shotsOf(fight.trace);
  const shot = shots[number - 1];
  if (shot === undefined) return undefined;
  const barAt = barsIn(fight, window);
  const open = (other: Shot) => onPick({ graph, bar: barAt(other.t) ?? '', shot: other.number });
  const extras = fight.trace.filter(({ t, extraOf }) => extraOf && Math.abs(t - shot.t) < EPSILON);
  const nameOf = namesIn(library);
  const summary = shotSummaryOf(shot, { library, words });
  return {
    title: `${capitalised(words.shot)} ${String(number)}`,
    words,
    where: whereOf(fight, shot),
    ...defined({ place: placeOf(shot, shots, barAt) }),
    previous: stepTo(shots[number - 2], 'first', { open, words }),
    next: stepTo(shots[number], 'last', { open, words }),
    onClose: () => onPick(undefined),
    pellets: pelletsOf(shot, library),
    summary,
    breakdown: {
      pellets: shot.hits,
      extras,
      nameOf,
      summary,
      words,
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
  const barAt = barsIn(fight, window);
  return (graph: string) => {
    const number = openOn(picked, graph);
    const shot = number === undefined ? undefined : shots[number - 1];
    const selected = shot === undefined ? picked?.bar : barAt(shot.t);
    return {
      ...(picked?.graph === graph && selected !== undefined && { selected }),
      onSelect: (bar: string) => {
        const first = shots.find(({ t }) => barAt(t) === bar);
        onPick({ graph, bar, ...(first && { shot: first.number }) });
      },
      panel: number === undefined ? undefined : panelOf(picking, graph, number),
    };
  };
};
