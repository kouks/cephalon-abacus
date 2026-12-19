import { formatShort, formatSeconds } from '@/format/numbers';
import { theme } from '@/theme/Theme.css';

import type { RunBin, RunUnit } from './runs';
import type { Bar } from './series';

/** The bar of the runs with no place among the others: those that never cleared a group. */
export const REST = 'rest';

/** Where a value sits along the plot: the best on the left, so DPS runs from its most. */
export const placeOf = (unit: RunUnit, value: number) => (unit === 'dps' ? -value : value);

const stretchOf = (unit: RunUnit, { from, until }: RunBin) =>
  unit === 'dps'
    ? `at ${formatShort(-until)} to ${formatShort(-from)} DPS`
    : `in ${formatSeconds(from)} to ${formatSeconds(until)}`;

const colorOf = (id: string, picked: string | undefined) =>
  id === picked ? theme.color.accent.base : theme.color.text.muted;

type Rest = { readonly label: string; readonly count: number };

type Bars = {
  readonly unit: RunUnit;
  readonly picked: string | undefined;
  readonly rest: Rest | undefined;
};

/** A bar for each bin with runs in it, then the rest's, outlined, two bins apart from them. */
export const runBarsOf = (bins: readonly RunBin[], { unit, picked, rest }: Bars) => {
  const last = bins.at(-1) ?? { from: 0, until: 1 };
  const width = last.until - last.from;
  const bars = bins.flatMap((bin, index): readonly Bar[] => {
    const [id, value] = [String(index), bin.runs.length];
    if (value === 0) return [];
    const runs = `${String(value)} ${value === 1 ? 'run' : 'runs'}`;
    return [
      {
        id,
        ...{ t: bin.from, until: bin.until },
        label: `${runs} ${stretchOf(unit, bin)}`,
        segments: [{ key: 'runs', value, color: colorOf(id, picked) }],
      },
    ];
  });
  if (rest === undefined) return { bars, end: last.until };
  const end = last.until + 3 * width;
  const color = colorOf(REST, picked);
  const segments = [{ key: 'runs', value: rest.count, color, isOutlined: true }];
  return {
    bars: [...bars, { id: REST, t: end - width, until: end, label: rest.label, segments }],
    end,
  };
};
