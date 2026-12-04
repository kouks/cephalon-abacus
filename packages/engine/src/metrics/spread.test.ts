import { describe, expect, it } from 'vitest';

import { spreadOf } from './spread';

const runsOf = (kills: readonly (number | undefined)[]) =>
  kills.map((timeToKill, index) => ({
    damage: 100 * (index + 1),
    lasted: timeToKill ?? 10,
    ...(timeToKill === undefined ? {} : { timeToKill }),
  }));

describe('the spread of a Monte Carlo fight (BIBLE §9)', () => {
  it('has each quantile at the run that reaches it, by nearest rank', () => {
    const kills = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const { timeToKill, killed } = spreadOf(runsOf(kills), { seed: 1 });
    expect(killed).toBe(1);
    expect(timeToKill).toEqual({ mean: 5.5, p10: 1, median: 5, p90: 9 });
  });

  it('counts a run the enemy lived through as never killing it', () => {
    const kills = [1, 2, 3, 4, 5, 6, 7, 8, undefined, undefined];
    const { timeToKill, killed } = spreadOf(runsOf(kills), { seed: 1 });
    expect(killed).toBe(0.8);
    expect(timeToKill).toEqual({ p10: 1, median: 5 });
  });

  it('has each run’s damage over how long it lasted as its DPS', () => {
    const { dps } = spreadOf(runsOf([1, 2, undefined]), { seed: 1 });
    expect(dps).toEqual({ mean: (100 + 100 + 30) / 3, p10: 30, median: 100, p90: 100 });
  });
});
