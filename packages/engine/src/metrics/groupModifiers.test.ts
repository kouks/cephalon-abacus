import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { add, mod } from '@/testing/build';
import { AT_LEVEL_1, BRUTE, CHIEF, GRUNT, groupOf, RIFLE } from '@/testing/group';
import { measureBuild, simulateBuild } from '@/testing/metrics';

/** A mission modifier that halves what an Eximus takes, as Entropic Eximus does by nine tenths. */
const HALVED = mod('halved', [add('enemy.damage', -0.5, { op: 'MULTIPLY' })], {
  kind: 'mission',
  enemies: { with: ['eximus'] },
});

const ENEMIES = [GRUNT, BRUTE, { ...CHIEF, flags: ['eximus'] }];

const scenarioOf = (id: string, modifiers: readonly object[]) => ({
  modules: [HALVED],
  build: { modules: [] },
  attacks: [RIFLE],
  enemies: ENEMIES,
  scenario: { enemy: { ...AT_LEVEL_1, id, modifiers }, duration: 10, runs: 1 },
});

/** The fight against a chief, a grunt and a brute, the first of them the scenario's enemy. */
const fightOf = (modifiers: readonly object[], change: object = {}) => {
  const { scenario, ...setup } = scenarioOf('chief', modifiers);
  const group = groupOf(['chief', 'grunt', 'brute', 'brute']);
  const { timeline } = simulateBuild({ ...setup, scenario: { ...scenario, group, ...change } });
  return must(timeline.group, 'A group fight has its group').enemies;
};

const ON = [{ moduleId: 'halved' }];

describe('a modifier only some of a group can carry (BIBLE §18, ABA-595)', () => {
  const [chief, grunt] = fightOf(ON);
  const bare = fightOf([]);
  const [bareChief, bareGrunt] = bare;

  it('halves what its Eximus take, and leaves the others alone', () => {
    expect(chief?.timeToKill).toBeGreaterThan(bareChief?.timeToKill ?? Infinity);
    expect(grunt?.timeToKill).toBeCloseTo(bareGrunt?.timeToKill ?? Infinity, 9);
  });

  it('counts in the effective health of those that carry it, hit or not', () => {
    const healths = [2 * (bareChief?.effectiveHealth ?? 0), 400, 1000, 1000];
    const healthOf = ({ effectiveHealth }: (typeof bare)[number]) => effectiveHealth;
    expect(fightOf(ON).map(healthOf)).toEqual(healths);
    // Over before its second shot: nothing hit but the first.
    const short = fightOf(ON, { duration: 0.1 });
    expect(short.filter(({ taken }) => taken.asTarget > 0)).toHaveLength(1);
    expect(short.map(healthOf)).toEqual(healths);
  });

  it('does nothing to one enemy that can’t carry it', () => {
    const perShot = (id: string, modifiers: readonly object[]) =>
      measureBuild(scenarioOf(id, modifiers)).perShot;
    expect(perShot('grunt', ON)).toBe(perShot('grunt', []));
    expect(perShot('chief', ON)).toBeCloseTo(perShot('chief', []) / 2, 9);
  });
});
