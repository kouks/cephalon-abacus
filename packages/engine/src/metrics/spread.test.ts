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

  it('keeps each run, and picks the fastest, the median and the slowest by their index', () => {
    const runs = runsOf([3, 1, undefined, 2]);
    const { each, picks } = spreadOf(runs, { seed: 1 });
    expect(each).toEqual(runs);
    expect(picks).toEqual({ fastest: 1, median: 3, slowest: 2 });
  });

  it('counts a group’s dead in each run, and picks by them before the damage (ABA-589)', () => {
    const runs = [6, 3, 5].map((died, index) => ({ damage: 100 * (index + 1), lasted: 10, died }));
    const { died, picks, each } = spreadOf(runs, { seed: 1 });
    expect(died).toEqual({ mean: 14 / 3, p10: 3, median: 5, p90: 6 });
    expect(picks).toEqual({ fastest: 0, median: 2, slowest: 1 });
    expect(each.map((run) => run.died)).toEqual([6, 3, 5]);
    const alone = spreadOf(runsOf([1, undefined]), { seed: 1 });
    expect(alone).not.toHaveProperty('died');
  });

  it('picks among runs the enemy lived through by the damage they dealt, the most first', () => {
    expect(spreadOf(runsOf([undefined, undefined]), { seed: 1 }).picks).toEqual({
      fastest: 1,
      median: 1,
      slowest: 0,
    });
  });
});
