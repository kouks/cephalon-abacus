import type { SimulationResult } from '@abacus/engine';

import { formatShort, formatStat } from '@/format/numbers';
import type { Range } from '@/graphs/time';

import { eventsOf } from './events';

/** A stretch of the run the Select offers: the whole run has no range. */
export type Window = { readonly id: string; readonly label: string; readonly range?: Range };

export const WHOLE_RUN: Window = { id: 'whole', label: 'Whole run' };

const EPSILON = 1e-6;

const isSame = (one: Range, other: Range) =>
  Math.abs(one.from - other.from) < EPSILON && Math.abs(one.until - other.until) < EPSILON;

/**
 * The reloads, and the casts in place of one, which take no time (ABA-388): a module's, as a cast at
 * the cast rate has none.
 */
export const reloadsOf = ({
  timeline,
}: SimulationResult): readonly { t: number; until: number; castBy?: string }[] =>
  timeline.events.flatMap((event) => {
    if (event.kind === 'reload') return [{ t: event.t, until: event.until }];
    return event.kind === 'cast' && event.source !== undefined
      ? [{ t: event.t, until: event.t, castBy: event.source.name }]
      : [];
  });

/** Each magazine, from the run's start or a reload's end until the next reload, or the run's end. */
const magazinesOf = (fight: SimulationResult): readonly Window[] => {
  const reloads = reloadsOf(fight);
  if (reloads.length === 0) return [];
  const starts = [0, ...reloads.map(({ until }) => until)];
  return starts.flatMap((from, index) => {
    const until = reloads[index]?.t ?? fight.lasted;
    if (until - from < EPSILON) return [];
    return [
      {
        id: `magazine-${String(index + 1)}`,
        label: `Magazine ${String(index + 1)}`,
        range: { from, until },
      },
    ];
  });
};

/** Each stretch in the Incarnon form. */
const formsOf = (fight: SimulationResult): readonly Window[] =>
  eventsOf(fight)
    .filter(({ kind, until }) => kind === 'incarnon' && until !== undefined)
    .map(({ t, until }, index) => ({
      id: `form-${String(index + 1)}`,
      label: `Incarnon form ${String(index + 1)}`,
      range: { from: t, until: until ?? fight.lasted },
    }));

/** The windows to pick from, and the one dragged where it is none of them: "9 to 12 s". */
export const windowsOf = (fight: SimulationResult, dragged?: Range): readonly Window[] => {
  const windows = [WHOLE_RUN, ...magazinesOf(fight), ...formsOf(fight)];
  if (dragged === undefined || windows.some(({ range }) => range && isSame(range, dragged))) {
    return windows;
  }
  const label = `${formatStat(dragged.from)} to ${formatStat(dragged.until)} s`;
  return [...windows, { id: 'dragged', label, range: dragged }];
};

/** The window a range is, of those offered. */
export const windowOf = (windows: readonly Window[], range: Range | undefined) =>
  (range === undefined
    ? undefined
    : windows.find((each) => each.range && isSame(each.range, range))) ?? WHOLE_RUN;

/** What the run dealt in a range, direct and DoT, from the steps that start in it. */
const dealtIn = ({ series }: SimulationResult, { from, until }: Range) =>
  series.direct.reduce((sum, direct, index) => {
    const t = index * series.step;
    const isIn = t >= from - 1e-9 && t < until - 1e-9;
    return isIn ? sum + direct + (series.dot[index] ?? 0) : sum;
  }, 0);

/** A window in numbers, each with its unit: its length where it isn't the whole run, its damage and DPS. */
export const windowWordsOf = (fight: SimulationResult, range: Range | undefined) => {
  const { from, until } = range ?? { from: 0, until: fight.lasted };
  const damage = dealtIn(fight, { from, until });
  const seconds = until - from;
  return [
    ...(range === undefined ? [] : [{ value: formatStat(seconds), unit: 's' }]),
    { value: formatShort(damage), unit: 'damage' },
    { value: formatShort(seconds > 0 ? damage / seconds : 0), unit: 'DPS' },
  ];
};
