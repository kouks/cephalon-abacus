import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { firedAttacks } from '#data/schema/weaponAttacks.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { simulate } from '#engine/api.ts';

import { realLibrary as library } from './realAttack.ts';

const weapon = must(library.weapons.get('sepulcrum'), 'sepulcrum');

/** The Sepulcrum's primary fire at Lancers, a group of 16 in a square 2 m apart, or one alone. */
const fightOf = (count: number) => {
  const placed = Array.from({ length: count }, (_, n) => ({
    id: 'lancer',
    x: 2 * (n % 4),
    y: 10 + 2 * Math.floor(n / 4),
  }));
  const fought = scenarioSchema.parse({
    ...scenario,
    build: { ...scenario.build, weaponId: 'sepulcrum', attackId: 'primary-fire', modules: [] },
    enemy: { id: 'lancer', level: 10, steelPath: false, modifiers: [] },
    duration: 30,
    ...(count > 1 && { group: { placed, targeting: { rule: 'value' } } }),
  });
  return simulate(fought, library);
};

describe('the Sepulcrum’s lock-on missiles (its page, Pavel, ABA-645)', () => {
  it('are no firing mode of its own, but a volley of 5 within 80 m that 5 kills charge', () => {
    expect(firedAttacks(weapon.attacks).map(({ id }) => id)).toEqual(['primary-fire']);
    const missile = must(
      weapon.attacks.find(({ id }) => id === 'lock-on-mode'),
      'Its missile',
    );
    expect(missile.volley).toEqual({ kills: 5, targets: 5, range: 80 });
    expect(missile.linkedAttacks).toEqual(['lock-on-radial-attack']);
  });

  it('fire in a group as its kills fill the gauge, each bursting in 3 m', () => {
    const { trace, timeline } = fightOf(16);
    const missiles = trace.filter(({ extraOf }) => extraOf?.id === 'lock-on-mode');
    const dead = must(timeline.group, 'A group fight').enemies.filter(
      ({ diedAt }) => diedAt !== undefined,
    );
    expect(missiles.length).toBeGreaterThan(0);
    expect(new Set(missiles.map(({ extraOf }) => extraOf?.name))).toEqual(
      new Set(['Lock-On Mode']),
    );
    expect(dead).toHaveLength(16);
    // The missile is Impact, Puncture and Slash; its 3 m burst, Heat alone.
    const bursts = missiles.filter(({ perType }) => (perType.get('heat') ?? 0) > 0);
    expect(bursts.length).toBeGreaterThan(0);
    expect(bursts.length).toBeLessThan(missiles.length);
  });

  it('never fire against one enemy', () => {
    const { trace } = fightOf(1);
    expect(trace.some(({ extraOf }) => extraOf?.id === 'lock-on-mode')).toBe(false);
  });
});
