import { formatCompact, formatDamage, formatStat } from '@/format/numbers';
import type { Bar } from '@/graphs/series';

import { binOf } from './bars';
import { type Line, valueAt } from './lines';

const sumOf = (bar: Bar, isHatched: boolean) =>
  bar.segments
    .filter((segment) => (segment.isHatched === true) === isHatched)
    .reduce((sum, { value }) => sum + value, 0);

/** Health, shields, Overguard and armor are whole numbers; the gauge and combo aren't. */
const lineWords = ({ id }: Line, value: number) =>
  id === 'gauge' || id === 'combo' ? formatStat(value) : formatDamage(value);

type Of = {
  readonly lasted: number;
  readonly bars: readonly Bar[];
  readonly lines: readonly Line[];
};

/**
 * A graph's numbers, a row for each bar's stretch of the run: its direct damage and DoT, and each
 * line at the stretch's start.
 */
export const tableOf = ({ lasted, bars, lines }: Of) => {
  const bin = binOf(lasted);
  const times = Array.from({ length: Math.ceil(lasted / bin - 1e-9) }, (_, index) => index * bin);
  return {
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
  };
};

/** What a line's scale ends at: its most where it is alone, or each line's own most. */
export const sideOf = (lines: readonly Line[]) => {
  const [line] = lines;
  if (line === undefined) return undefined;
  return lines.length === 1 ? formatCompact(line.most) : '100%';
};
