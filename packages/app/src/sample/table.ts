import { formatCompact, formatDamage, formatStat } from '@/format/numbers';
import type { Bar } from '@/graphs/series';

import { type Line, valueAt } from './lines';

const sumOf = (bar: Bar, isHatched: boolean) =>
  bar.segments
    .filter((segment) => (segment.isHatched === true) === isHatched)
    .reduce((sum, { value }) => sum + value, 0);

/** Health, shields, Overguard and armor are whole numbers; the gauge and combo aren't. */
export const lineWords = ({ id }: Line, value: number) =>
  id === 'gauge' || id === 'combo' ? formatStat(value) : formatDamage(value);

type Of = {
  /** Where each bar's stretch starts, bars or none. */
  readonly times: readonly number[];
  readonly bars: readonly Bar[];
  readonly lines: readonly Line[];
};

/**
 * A graph's numbers, a row for each bar's stretch of the window: its direct damage and DoT, and
 * each line at the stretch's start.
 */
export const tableOf = ({ times, bars, lines }: Of) => ({
  columns: [
    'Time',
    ...(bars.length > 0 ? ['Direct', 'DoT'] : []),
    ...lines.map(({ label }) => label),
  ],
  rows: times.map((t, index) => {
    const bar = bars[index];
    return [
      `${formatStat(t)} s`,
      ...(bar === undefined
        ? []
        : [formatDamage(sumOf(bar, false)), formatDamage(sumOf(bar, true))]),
      ...lines.map((line) => lineWords(line, valueAt(line.points, t))),
    ];
  }),
});

/** A scale's ticks, top to 0; none where nothing is drawn. */
export const ticksOf = (most: number) =>
  most > 0 ? [formatCompact(most), formatCompact(Number((most / 2).toPrecision(2))), '0'] : [];

/** The lines' scale: its most where a line is alone, or each line's own most. */
export const sideOf = (lines: readonly Line[]) => {
  const [line] = lines;
  if (line === undefined) return [];
  return lines.length === 1 ? ticksOf(line.most) : ['100%', '50%', '0'];
};
