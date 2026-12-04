/** Over every run: the mean, and the values a tenth, half and nine tenths of the runs reach. */
export type Quantiles = {
  readonly mean: number;
  readonly p10: number;
  readonly median: number;
  readonly p90: number;
};

/** How a Monte Carlo fight's runs came out (BIBLE §9). */
export type Spread = {
  readonly runs: number;
  readonly seed: number;
  /** The share of the runs in which the enemy died. */
  readonly killed: number;
  /** Each run's damage, direct and DoT, over how long it lasted. */
  readonly dps: Quantiles;
  /**
   * Seconds until the enemy died. A run it lived through counts as never: the mean is absent unless
   * every run killed, and so is a quantile that falls on such a run.
   */
  readonly timeToKill: Partial<Quantiles>;
};

/** One run, as the spread counts it. */
export type Run = {
  readonly damage: number;
  readonly lasted: number;
  readonly timeToKill?: number;
};

/** The nearest-rank quantile: the value a share of the sorted values reach. */
const rank = (sorted: readonly number[], share: number): number =>
  sorted[Math.max(Math.ceil(share * sorted.length) - 1, 0)] ?? Number.NaN;

const quantilesOf = (values: readonly number[]): Quantiles => {
  const sorted = [...values].sort((one, other) => one - other);
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  return { mean, p10: rank(sorted, 0.1), median: rank(sorted, 0.5), p90: rank(sorted, 0.9) };
};

/** Only the finite ones: a run the enemy lived through never kills it. */
const finiteOnly = (quantiles: Quantiles): Partial<Quantiles> =>
  Object.fromEntries(Object.entries(quantiles).filter(([, value]) => Number.isFinite(value)));

type Of = { readonly seed: number };

export const spreadOf = (runs: readonly Run[], { seed }: Of): Spread => {
  const kills = runs.map(({ timeToKill }) => timeToKill ?? Number.POSITIVE_INFINITY);
  return {
    runs: runs.length,
    seed,
    killed: kills.filter(Number.isFinite).length / runs.length,
    dps: quantilesOf(runs.map(({ damage, lasted }) => damage / lasted)),
    timeToKill: finiteOnly(quantilesOf(kills)),
  };
};
