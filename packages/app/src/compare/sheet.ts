import {
  formatBonus,
  formatDamage,
  formatSeconds,
  formatShort,
  formatStat,
} from '@/format/numbers';
import type { Metric } from '@/results/results';

import type { SheetBuild } from './columns';

export type Direction = 'better' | 'worse' | 'same';

/** A metric of a build: its value, how it changed against the baseline's, and a note. */
export type ResultCell = {
  readonly value: string;
  readonly change?: { readonly text: string; readonly direction: Direction };
  readonly note?: string;
};

const NONE = '—';

const valueOf = ({ value, unit }: Metric) => {
  if (value === undefined) return NONE;
  return unit === 'damage' ? formatDamage(value) : formatSeconds(value);
};

const directionOf = (gain: number): Direction => {
  if (gain > 0) return 'better';
  return gain < 0 ? 'worse' : 'same';
};

/** The change in words, "+18%", and whether it helps: a shorter time to kill does. */
const changeOf = (metric: Metric, base: Metric | undefined) => {
  if (metric.value === undefined || base?.value === undefined || base.value === 0) return {};
  const by = metric.value / base.value - 1;
  const direction = directionOf(metric.unit === 'seconds' ? -by : by);
  return { change: { text: formatBonus(by), direction } };
};

/**
 * The middle 80% of the runs, "71,230–102,050", with how many killed, "10.4–14.9 s · 100% kill", or
 * what it says.
 */
const noteOf = ({ spread, unit, note }: Metric) => {
  if (spread === undefined) return note === undefined ? {} : { note };
  const range =
    unit === 'damage'
      ? `${formatShort(spread.p10)}–${formatShort(spread.p90)}`
      : `${formatStat(spread.p10)}–${formatStat(spread.p90)} s`;
  return { note: note === undefined ? range : `${range} · ${note}` };
};

/** A row for each metric, a cell for each build, the others' with their change. */
export const resultRowsOf = (builds: readonly SheetBuild[], baseline: string) => {
  const base = builds.find(({ id }) => id === baseline)?.metrics;
  const labels = builds.find(({ metrics }) => metrics !== undefined)?.metrics ?? [];
  return labels.map(({ label }, index) => ({
    label,
    cells: builds.map(({ id, metrics }): ResultCell => {
      const metric = metrics?.[index];
      if (metric === undefined) return { value: NONE };
      return {
        value: valueOf(metric),
        ...(id !== baseline && changeOf(metric, base?.[index])),
        ...noteOf(metric),
      };
    }),
  }));
};
