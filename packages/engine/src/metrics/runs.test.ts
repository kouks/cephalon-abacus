import { describe, expect, it } from 'vitest';

import { mergeRuns, simulate, simulateRuns } from '@/api';
import { AT_LEVEL_1, groupOf, groupSetupOf } from '@/testing/group';
import { attackOf, fightOf } from '@/testing/metrics';

const RUNS = 6;

const montecarlo = { mode: 'montecarlo', runs: RUNS, seed: 3, duration: 2 };

const SHOTGUN = {
  attacks: [
    attackOf('normal', {
      damage: { impact: 20, slash: 20 },
      multishot: 7,
      critChance: 0.5,
      critMultiplier: 2,
      statusChance: 0.3,
      flags: ['canHeadshot', 'canCrit'],
    }),
  ],
};

const BEAM = {
  attacks: [
    attackOf('normal', {
      trigger: 'held',
      shotType: 'continuous',
      beam: { rampStartPct: 0.3, rampTime: 0.6, decayDelay: 0.8, decayTime: 2 },
      fireRate: 10,
      critChance: 0.3,
      statusChance: 0.4,
      flags: ['canCrit'],
    }),
  ],
};

/** The test stance's neutral combo on a heavy blade, as the stance fight tests have it. */
const MELEE = {
  attacks: [
    attackOf('normal', {
      fireRate: 2,
      ammoCost: 0,
      statusChance: 0.5,
      critChance: 0.4,
      flags: ['canHeadshot', 'canCrit'],
    }),
  ],
  weaponChange: {
    melee: { range: 2.9, comboDuration: 5, followThrough: 0.6, stanceClass: 'heavy-blade' },
  },
  build: { stance: { id: 'test-stance', combo: 'neutral' } },
};

/** A rifle that crits now and then for a lot, so more of a group die in some runs than in others. */
const LUCKY = { critChance: 0.2, critMultiplier: 6, statusChance: 0.3, flags: ['canCrit'] };
const GROUP = {
  ...groupSetupOf({ attacks: [attackOf('normal', LUCKY)] }),
  scenario: {
    enemy: { id: 'grunt', ...AT_LEVEL_1 },
    group: groupOf(['grunt', 'brute', 'chief', 'grunt', 'grunt', 'brute'], { retarget: 0.1 }),
  },
};

const BUILDS = {
  shotgun: { ...SHOTGUN, scenario: {} },
  beam: { ...BEAM, scenario: {} },
  'melee with a stance': { ...MELEE, scenario: {} },
  'rifle against a group': GROUP,
};

/** The runs in ranges of `size`, the last one short. */
const rangesOf = (size: number) =>
  Array.from({ length: Math.ceil(RUNS / size) }, (_, index) => ({
    from: index * size,
    to: Math.min((index + 1) * size, RUNS),
  }));

type Fight = ReturnType<typeof fightOf>;

const partsOf = ({ scenario, library }: Fight, size: number) =>
  rangesOf(size).map((range) => simulateRuns(scenario, library, range));

describe('a Monte Carlo fight in ranges of its runs (ABA-324)', () => {
  describe.each(Object.entries(BUILDS))('of a %s', (_, build) => {
    const fight = fightOf({ ...build, scenario: { ...montecarlo, ...build.scenario } });
    const whole = simulate(fight.scenario, fight.library);

    it.each([1, 2, 4, RUNS])('merges ranges of %i runs, in any order, into the whole', (size) => {
      expect(mergeRuns(partsOf(fight, size).toReversed())).toEqual(whole);
    });
  });

  it('is of runs that differ, in how many of the group died too', () => {
    const fight = fightOf({ ...GROUP, scenario: { ...montecarlo, ...GROUP.scenario } });
    const each = simulate(fight.scenario, fight.library).spread?.each ?? [];
    expect(new Set(each.map(({ died }) => died)).size).toBeGreaterThan(1);
  });

  const { scenario, library } = fightOf({ ...SHOTGUN, scenario: montecarlo });

  it('shows only the first run of all', () => {
    const [first, second] = partsOf({ scenario, library }, 3);
    expect(first?.shown).toBeDefined();
    expect(second?.shown).toBeUndefined();
  });

  it('says after each run how many of the range are done', () => {
    const heard: (readonly [number, number])[] = [];
    const onProgress = (done: number, total: number) => heard.push([done, total]);
    simulateRuns(scenario, library, { from: 4, to: 6, onProgress });
    expect(heard).toEqual([
      [1, 2],
      [2, 2],
    ]);
  });

  it('takes no range outside the runs, and no parts that leave a gap or overlap', () => {
    expect(() => simulateRuns(scenario, library, { from: 2, to: 2 })).toThrow('No runs 2 to 2');
    expect(() => simulateRuns(scenario, library, { from: 4, to: 7 })).toThrow('No runs 4 to 7');
    const part = (from: number, to: number) => simulateRuns(scenario, library, { from, to });
    expect(() => mergeRuns([part(0, 2), part(3, 6)])).toThrow('from 2 don');
    expect(() => mergeRuns([part(0, 3), part(2, 6)])).toThrow('from 3 don');
    expect(() => mergeRuns([part(1, 6)])).toThrow('from 0 don');
  });
});
