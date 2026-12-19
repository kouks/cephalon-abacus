import { formatBonus, formatMetric, formatShort, formatStat } from '@/format/numbers';
import type { Metric } from '@/results/metric';

import type { SheetBuild } from './columns';

export type Direction = 'better' | 'worse' | 'same';

/** A metric of a build: its value, how it changed against the baseline's, and a note. */
export type ResultCell = {
  readonly value: string;
  readonly change?: { readonly text: string; readonly direction: Direction };
  readonly note?: string;
};

const directionOf = (gain: number): Direction => {
  if (gain > 0) return 'better';
  return gain < 0 ? 'worse' : 'same';
};

/** The change in words, "+18%", and whether it helps: a shorter time to kill does. */
const changeOf = (metric: Metric, base: Metric | undefined) => {
  if (metric.value === undefined || !base?.value) return {};
  // A build that cleared the group and one that didn't have nothing to compare.
  if (metric.unit !== base.unit) return {};
  const by = metric.value / base.value - 1;
  const direction = directionOf(metric.unit === 'seconds' ? -by : by);
  return { change: { text: formatBonus(by), direction } };
};

const RANGES: Readonly<Record<Metric['unit'], (p10: number, p90: number) => string>> = {
  damage: (p10, p90) => `${formatShort(p10)}–${formatShort(p90)}`,
  seconds: (p10, p90) => `${formatStat(p10)}–${formatStat(p90)} s`,
  killed: (p10, p90) => `${formatStat(p10)}–${formatStat(p90)}`,
};

/**
 * The middle 80% of the runs, "71,230–102,050", with how many killed, "10.4–14.9 s · 100% kill", or
 * what it says.
 */
const noteOf = ({ spread, unit, note }: Metric) => {
  if (spread === undefined) return note === undefined ? {} : { note };
  const range = RANGES[unit](spread.p10, spread.p90);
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
      if (metric === undefined) return { value: '—' };
      return {
        value: formatMetric(metric),
        ...(id !== baseline && changeOf(metric, base?.[index])),
        ...noteOf(metric),
      };
    }),
  }));
};
