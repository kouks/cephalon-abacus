import { formatDamage, formatSeconds } from '@/format/numbers';

/** What runs are measured by: time to kill, the fewest best, or DPS, the most best. */
export type RunUnit = 'seconds' | 'dps';

/** A stretch of times to kill, and the runs (by index) that killed in it. */
export type RunBin = {
  readonly from: number;
  readonly until: number;
  readonly runs: readonly number[];
};

/** The nearest-rank quantile, as the engine's spread takes it: the value a share of the runs reach. */
export const quantileOf = (values: readonly number[], share: number) => {
  const sorted = [...values].sort((one, other) => one - other);
  return sorted[Math.max(Math.ceil(share * sorted.length) - 1, 0)] ?? Number.NaN;
};

/** Each run's time to kill in one of `count` even stretches from the fastest to the slowest. */
export const binsOf = (times: readonly number[], count: number): readonly RunBin[] => {
  if (times.length === 0) return [];
  const low = Math.min(...times);
  const width = (Math.max(...times) - low) / count || 1;
  const runs = Array.from({ length: count }, (): number[] => []);
  times.forEach((time, run) => {
    runs[Math.min(Math.floor((time - low) / width), count - 1)]?.push(run);
  });
  return runs.map((inBin, index) => ({
    from: low + index * width,
    until: low + (index + 1) * width,
    runs: inBin,
  }));
};

/** The run a bin stands for: its median, by time to kill. */
export const runOf = (bin: RunBin, times: readonly number[]) => {
  const sorted = [...bin.runs].sort((one, other) => (times[one] ?? 0) - (times[other] ?? 0));
  return sorted[Math.floor((sorted.length - 1) / 2)];
};

/** The best tenth's edge, the median and the worst tenth's: DPS's best are its most. */
const QUANTILES = {
  seconds: [
    { key: 'best', label: 'Fastest 10%', share: 0.1, more: ' or less' },
    { key: 'median', label: 'Median', share: 0.5, more: '' },
    { key: 'worst', label: 'Slowest 10%', share: 0.9, more: ' or more' },
  ],
  dps: [
    { key: 'best', label: 'Top 10%', share: 0.9, more: ' or more' },
    { key: 'median', label: 'Median', share: 0.5, more: '' },
    { key: 'worst', label: 'Bottom 10%', share: 0.1, more: ' or less' },
  ],
} as const;

/** A run's value with its unit: "14.46 s", "3,363 DPS". */
export const runValueWords = (unit: RunUnit, value: number) =>
  unit === 'dps' ? `${formatDamage(value)} DPS` : formatSeconds(value);

/** The runs' best tenth's edge, median and worst tenth's edge, each in words with its unit. */
export const quantileWordsOf = (values: readonly number[], unit: RunUnit) =>
  QUANTILES[unit].map(({ key, label, share, more }) => {
    const value = quantileOf(values, share);
    return { key, label, value, words: runValueWords(unit, value), more };
  });
