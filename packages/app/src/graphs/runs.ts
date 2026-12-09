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
