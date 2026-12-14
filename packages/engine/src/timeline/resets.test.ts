import { describe, expect, it } from 'vitest';

import { add, mod } from '@/testing/build';
import { attackOf, simulateBuild } from '@/testing/metrics';

/** Secondary Enervate at rank 5: +10% flat critical chance a hit, gone after 6 big crits (its wiki page). */
const ENERVATE = mod('secondary-enervate', [
  add('crit.chanceFlat', 0.1, {
    op: 'ADD',
    condition: {
      trigger: 'onHit',
      target: 'self',
      stacks: { max: 30, perTrigger: 1, decay: 'all', resetOn: 'onBigCrit', resetAfter: 6 },
    },
  }),
]);

/** The test rifle at 0% critical chance that can crit, at 10 shots a second. */
const CRITLESS = { critChance: 0, critMultiplier: 2, fireRate: 10, flags: ['canCrit'] };

/** Enervate's stacks at each shot of a fight, in the order they hit. */
const stacksAt = (attack: object, all = 'off') => {
  const { trace } = simulateBuild({
    modules: [ENERVATE],
    attacks: [attackOf('normal', { ...CRITLESS, ...attack })],
    build: { conditionals: { all, overrides: [] } },
    scenario: { duration: 3 },
  });
  const byTime = new Map<number, number>();
  for (const { t, switches = [] } of trace) {
    byTime.set(t, switches[0]?.stacks ?? 0);
  }
  return [...byTime.values()];
};

describe('Secondary Enervate in a fight (the wiki’s page, ABA-314)', () => {
  it('gains a stack a shot, which the shot that earns it doesn’t get', () => {
    expect(stacksAt({}).slice(0, 4)).toEqual([0, 1, 2, 3]);
  });

  it('goes after 6 big crits: past 100%, each shot is orange 10% more often, until 6.5 by the 21st', () => {
    const stacks = stacksAt({});
    expect(stacks[21]).toBe(21);
    expect(stacks[22]).toBe(0);
    expect(stacks[23]).toBe(1);
  });

  it('starts at none with every switch on, as only a fight builds its stacks (Pavel, ABA-412)', () => {
    expect(stacksAt({}, 'on').slice(0, 4)).toEqual([0, 1, 2, 3]);
  });

  it('gains a stack for each pellet of a projectile', () => {
    const projectile = { shotType: 'projectile', projectileSpeed: 100, multishot: 2 };
    expect(stacksAt(projectile).slice(0, 3)).toEqual([0, 2, 4]);
  });
});
