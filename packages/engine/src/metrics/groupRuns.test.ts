import { describe, expect, it } from 'vitest';

import { AT_LEVEL_1, groupOf, groupSetupOf } from '@/testing/group';
import { simulateBuild } from '@/testing/metrics';

import { DEFAULT_RUNS, GROUP_RUNS, runsOf } from './runs';

const group = { ...groupOf(['grunt', 'brute']), targeting: { rule: 'value' as const } };

describe('a Monte Carlo group fight’s runs (ABA-575, BIBLE §18)', () => {
  it('are fewer than one enemy’s where the scenario doesn’t say, and its own where it does', () => {
    expect(runsOf({})).toBe(DEFAULT_RUNS);
    expect(runsOf({ group })).toBe(GROUP_RUNS);
    expect(GROUP_RUNS).toBeLessThan(DEFAULT_RUNS);
    expect(runsOf({ group, runs: 7 })).toBe(7);
  });

  it('are what the fight takes', () => {
    const enemy = { id: 'grunt', ...AT_LEVEL_1 };
    const scenario = { enemy, mode: 'montecarlo', duration: 1, group };
    const { spread } = simulateBuild({ ...groupSetupOf({}), scenario });
    expect(spread?.runs).toBe(GROUP_RUNS);
  });
});
