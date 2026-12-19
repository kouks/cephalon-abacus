import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { simulate } from '#engine/api.ts';

import { realLibrary as library } from './realAttack.ts';

const MODS = ['serration', 'split-chamber', 'point-strike', 'vital-sense', 'infected-clip'];
const RUNS = 60;

type Fight = {
  readonly weaponId: string;
  readonly aim: object;
  readonly enemy?: string;
  readonly level?: number;
  readonly build?: object;
  readonly change?: object;
};

const fight = ({ weaponId, aim, enemy = 'neutral-dummy', level = 1, ...rest }: Fight) => {
  const build = { ...scenario.build, weaponId, modules: [], ...rest.build };
  const target = { id: enemy, level, steelPath: false, modifiers: [] };
  return simulate(
    scenarioSchema.parse({ ...scenario, build, enemy: target, aim, distance: 8, ...rest.change }),
    library,
  );
};

/** A modded rifle's time to kill: expected, and on average over drawn runs. */
const killed = (weaponId: string, enemy: string, aim: object) => {
  const build = { modules: [...MODS, 'stormbringer'].map((moduleId) => ({ moduleId })) };
  const at = { weaponId, aim, enemy, level: 120, build };
  const runsOf = { mode: 'montecarlo', runs: RUNS, seed: 5, duration: 120 };
  const { spread } = fight({ ...at, change: runsOf });
  return {
    expected: must(fight({ ...at, change: { duration: 120 } }).timeToKill, 'An expected kill'),
    drawn: must(spread?.timeToKill.mean, 'A kill in the runs'),
  };
};

describe('the expected time to kill with shots that miss (BIBLE §18)', () => {
  /** With part of the shots on the head, a hit's shares once rounded to less than a whole hit. */
  it.each([
    ['amprex', 'heavy-gunner', { head: 0.3, body: 0.7 }],
    ['amprex', 'heavy-gunner', { head: 0.3, body: 0.7, miss: 0.2 }],
    ['soma-prime', 'heavy-gunner', { head: 0.3, body: 0.7, miss: 0.5 }],
    ['soma-prime', 'corpus-tech', { head: 0, body: 1, miss: 0.2 }],
  ])('of %s on a %s is what the runs come to', (weaponId, enemy, aim) => {
    const { expected, drawn } = killed(weaponId, enemy, aim);
    expect(expected / drawn).toBeGreaterThan(0.88);
    expect(expected / drawn).toBeLessThan(1.12);
  });
});

describe('what a shot that misses charges (BIBLE §14, §18)', () => {
  it('fills an Incarnon gun’s gauge with the share that hits alone', () => {
    const swapsAt = (miss: number) => {
      const { timeline } = fight({
        weaponId: 'laetum',
        aim: { head: 1, body: 0, miss },
        build: { incarnonForm: true },
        change: { duration: 30 },
      });
      return timeline.events.filter(({ kind }) => kind === 'swap').map(({ t }) => t);
    };
    // A magazine of heads fills it; at half of them, the second one does, after a reload of 2 s.
    expect(swapsAt(0)[0]).toBeCloseTo(4.8, 9);
    expect(swapsAt(0.5)[0]).toBeCloseTo(4.8 + 2 + 4.8, 9);
    expect(swapsAt(1)).toEqual([]);
  });

  it('fills none of a gauge that any direct hit fills, where every shot misses', () => {
    const swapsAt = (miss: number) =>
      fight({
        weaponId: 'torid',
        aim: { head: 0, body: 1, miss },
        build: { incarnonForm: true },
        change: { duration: 60 },
      }).timeline.events.filter(({ kind }) => kind === 'swap').length;
    expect(swapsAt(0)).toBeGreaterThan(0);
    expect(swapsAt(1)).toBe(0);
  });

  it('turns on no melee form with a heavy attack that hits no one', () => {
    const swapsAt = (miss: number) =>
      fight({
        weaponId: 'innodem',
        aim: { head: 0, body: 1, miss },
        build: { incarnonForm: true, combo: 100, heavyAt: 5 },
        change: { duration: 5 },
      }).swaps?.length ?? 0;
    expect(swapsAt(0)).toBeGreaterThan(0);
    expect(swapsAt(1)).toBe(0);
  });

  it('counts for a melee weapon’s combo as often as it hits', () => {
    const comboAt = (miss: number) =>
      fight({
        weaponId: 'innodem',
        aim: { head: 0, body: 1, miss },
        change: { duration: 30 },
      }).trace.at(-1)?.combo;
    expect([comboAt(0), comboAt(0.5), comboAt(1)]).toEqual([2, 1, 1]);
  });
});
