import { describe, expect, it } from 'vitest';

import type { Fought } from './fight';
import { fightNumbersOf, fightOutcomeOf, runsLabel } from './fight';

const FIGHT: Fought = { timeToKill: 7.6663, lasted: 7.6663, direct: 1878.4, dot: 142.2 };

const SPREAD = {
  runs: 200,
  seed: 1,
  killed: 0.95,
  dps: { mean: 263.5, p10: 240, median: 262, p90: 290 },
  timeToKill: { p10: 7.07, median: 7.67 },
  each: [],
  picks: { fastest: 0, median: 0, slowest: 0 },
};

const valuesOf = (numbers: readonly { readonly label: string; readonly value: string }[]) =>
  Object.fromEntries(numbers.map(({ label, value }) => [label, value]));

describe('what the page shows of a fight', () => {
  it('has the fight’s numbers, and no spread in expected value', () => {
    const outcome = fightNumbersOf(FIGHT);
    expect(valuesOf(outcome.numbers)).toEqual({
      'Time to kill': '7.67 s',
      Lasted: '7.67 s',
      'Direct damage': '1,878',
      'DoT damage': '142',
      DPS: '264',
    });
    expect(outcome.spread).toEqual([]);
  });

  it('says a fight the enemy lived through didn’t kill it', () => {
    const outcome = fightNumbersOf({ lasted: 20, direct: 100, dot: 0 });
    expect(valuesOf(outcome.numbers)['Time to kill']).toBe('Not killed');
  });

  it('has the spread of every run in Monte Carlo', () => {
    const outcome = fightNumbersOf({ ...FIGHT, spread: SPREAD });
    expect(valuesOf(outcome.spread)).toEqual({
      Runs: '200',
      Seed: '1',
      'Runs that killed': '95%',
      'DPS, mean': '264',
      'DPS, 10th percentile': '240',
      'DPS, median': '262',
      'DPS, 90th percentile': '290',
      'Time to kill, mean': 'Not every run killed',
      'Time to kill, 10th percentile': '7.07 s',
      'Time to kill, median': '7.67 s',
      'Time to kill, 90th percentile': 'Not every run killed',
    });
  });

  it('has the problems of a scenario that has them, and nothing before a fight', () => {
    expect(fightOutcomeOf({ status: 'invalid', problems: ['mode: no'] })).toEqual({
      kind: 'problems',
      problems: ['mode: no'],
    });
    expect(fightOutcomeOf({ status: 'failed', message: 'No weapon' })).toEqual({
      kind: 'problems',
      problems: ['No weapon'],
    });
    expect(fightOutcomeOf(undefined)).toEqual({ kind: 'none' });
  });

  it('counts the runs done', () => {
    expect(runsLabel({ done: 40, total: 1200 })).toBe('40 of 1,200');
  });
});
