import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { simulate } from '#engine/api.ts';

import { realLibrary as library } from './realAttack.ts';

/** Heavy Gunners side by side, 1 m apart, 10 m away, fought for some seconds with a firing mode. */
const fightOf = ({ attackId, count, duration }: Record<string, number | string>) => {
  const placed = Array.from({ length: Number(count) }, (_, n) => ({
    id: 'heavy-gunner',
    x: n - (Number(count) - 1) / 2,
    y: 10,
  }));
  const fought = scenarioSchema.parse({
    ...scenario,
    build: { ...scenario.build, weaponId: 'tenet-diplos', attackId, modules: [] },
    enemy: { id: 'heavy-gunner', level: 100, steelPath: true, modifiers: [] },
    distance: 10,
    duration,
    group: { placed, targeting: { rule: 'value' } },
  });
  return must(simulate(fought, library).timeline.group, 'A group fight').enemies;
};

describe('the Tenet Diplos’s lock-on (its page, Pavel, ABA-644)', () => {
  it('fires 2 shots a target, then waits 0.5 s, and locks onto 7 more, spending their ammo', () => {
    const weapon = must(library.weapons.get('tenet-diplos'), 'tenet-diplos');
    const lock = must(
      weapon.attacks.find(({ id }) => id === 'lock-on-mode'),
      'Its lock-on',
    );
    expect(lock).toMatchObject({ burstCount: 2, fireRate: 2, ammoCost: 2, range: 60 });
    expect(lock.locksOn).toEqual({ targets: 7, spends: true });
  });

  it('hits 8 of 12 with a burst, where its auto fire hits 1', () => {
    const hit = (attackId: string) =>
      fightOf({ attackId, count: 12, duration: 0.05 }).filter(
        ({ taken }) => taken.asTarget + taken.splash > 0,
      ).length;
    expect(hit('lock-on-mode')).toBe(8);
    expect(hit('normal')).toBe(1);
  });

  it('reloads sooner with 8 locked than with 1', () => {
    const onTarget = (count: number) =>
      fightOf({ attackId: 'lock-on-mode', count, duration: 3 }).reduce(
        (sum, { taken }) => sum + taken.asTarget,
        0,
      );
    expect(onTarget(12)).toBeLessThan(onTarget(1) * 0.7);
  });
});
