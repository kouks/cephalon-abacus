import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { fightGroupOf as fight, groupOf } from '@/testing/group';
import { attackOf, BLAST } from '@/testing/metrics';

import { killTimeOf } from './groupTally';

/** A rifle that crits now and then for a lot, and a small explosion: the runs differ, and others are hit. */
const LUCKY = attackOf('normal', {
  critChance: 0.2,
  critMultiplier: 6,
  flags: ['canCrit'],
  linkedAttacks: ['blast'],
});

const RUNS = 4;
const GROUP = groupOf(['chief', 'grunt', 'brute', 'grunt', 'brute'], { retarget: 0.1 });

const lucky = (scenario: object) =>
  fight({
    attacks: [LUCKY, { ...BLAST, damage: { blast: 8 } }],
    scenario: { group: GROUP, duration: 2, ...scenario },
  });

const groupIn = ({ timeline }: ReturnType<typeof fight>) =>
  must(timeline.group, 'A group fight has its group');

type Enemies = ReturnType<typeof groupIn>['enemies'];

const sum = (values: readonly number[]) => values.reduce((all, each) => all + each, 0);

const takenIn = ({ enemies }: { readonly enemies: Enemies }) => ({
  asTarget: sum(enemies.map(({ taken }) => taken.asTarget)),
  splash: sum(enemies.map(({ taken }) => taken.splash)),
});

const diedOf = (enemies: Enemies, id: string) =>
  enemies.filter((enemy) => enemy.id === id && enemy.diedAt !== undefined).length;

const timesOf = (enemies: Enemies, id: string) =>
  enemies
    .flatMap((enemy) => (enemy.id === id ? (enemy.timeToKill ?? []) : []))
    .sort((one, other) => one - other);

describe('a group fight all told (BIBLE §18, ABA-590)', () => {
  it.each([{ mode: 'expected' }, { mode: 'montecarlo', runs: 1 }])(
    'is the fight shown’s where there is one: %o',
    (scenario) => {
      const result = lucky(scenario);
      const { kinds, taken } = must(result.summary.group, 'Its group');
      expect(kinds).toEqual(groupIn(result).kinds);
      expect(kinds.map(({ count }) => count)).toEqual([1, 2, 2]);
      expect(taken.asTarget).toBeCloseTo(takenIn(groupIn(result)).asTarget, 9);
      expect(taken.splash).toBeCloseTo(takenIn(groupIn(result)).splash, 9);
      expect(taken.splash).toBeGreaterThan(0);
      expect(taken.asTarget + taken.splash).toBeCloseTo(result.direct + result.dot, 9);
    },
  );

  it('is absent against one enemy, and in what an enemy of the group took alone', () => {
    expect(fight({}).summary).not.toHaveProperty('group');
    expect(groupIn(lucky({})).enemies[0]?.summary).not.toHaveProperty('group');
  });
});

describe('a group fight all told, over every run (ABA-590)', () => {
  const scenario = { mode: 'montecarlo', runs: RUNS };
  const { kinds, taken } = must(lucky(scenario).summary.group, 'Its group');
  const each = Array.from({ length: RUNS }, (_, run) => groupIn(lucky({ ...scenario, run })));
  const enemies = each.flatMap((group) => group.enemies);

  it('has a kind’s enemies and dead in a run on average', () => {
    expect(kinds.map(({ id, count }) => [id, count])).toEqual([
      ['chief', 1],
      ['grunt', 2],
      ['brute', 2],
    ]);
    for (const { id, died } of kinds) expect(died).toBeCloseTo(diedOf(enemies, id) / RUNS, 9);
    expect(kinds.some(({ died }) => !Number.isInteger(died))).toBe(true);
  });

  it('has the median of every run’s times to kill, not of the runs’ medians', () => {
    for (const { id, timeToKill } of kinds) {
      const times = timesOf(enemies, id);
      expect(timeToKill).toBe(times[Math.ceil(times.length / 2) - 1]);
    }
    expect(timesOf(enemies, 'grunt').length).toBeGreaterThan(RUNS);
  });

  it('has what the target and the others took in a run on average', () => {
    const all = takenIn({ enemies });
    expect(taken.asTarget).toBeCloseTo(all.asTarget / RUNS, 9);
    expect(taken.splash).toBeCloseTo(all.splash / RUNS, 9);
  });
});

it('has no time to kill for an enemy that dies before the weapon is ready to fire at it', () => {
  const died = (diedAt: number) =>
    killTimeOf(
      {
        foes: [{ layers: [], statuses: [], taken: { hit: 0, tick: 0, splash: 0 }, diedAt }],
        targets: [{ at: 1, target: 0, readyAt: 1.5 }],
        hitsOn: [],
        ticksOn: [],
      },
      0,
    );
  expect(died(1.25)).toEqual({});
  expect(died(2)).toEqual({ timeToKill: 0.5 });
});
