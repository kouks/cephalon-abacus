import { describe, expect, it } from 'vitest';

import { DEFAULT_ASSUMPTIONS } from '@/assumptions';
import { mod } from '@/testing/build';
import { attackOf, measureBuild } from '@/testing/metrics';

import { afflictions } from './afflictions';

const ON_ENEMY = new Map([
  ['bleed', 3],
  ['ignite', 0.5],
  ['knockdown', 1],
]);

const context = (assumptions = DEFAULT_ASSUMPTIONS) => ({
  stacks: ON_ENEMY,
  basesOf: new Map<string, readonly string[]>(),
  pellets: 1,
  fireRate: 1,
  weakPoint: false,
  attackTags: new Set<string>(),
  share: 1,
  assumptions,
});

describe('Melee Afflictions (the wiki’s Melee Afflictions page, ABA-306)', () => {
  it('adds 6 stacks of each status on an enemy a hit knocks down, as likely as each is there', () => {
    expect(afflictions(context(), [{ status: 'knockdown', count: 1 }])).toEqual([
      { among: ['bleed'], count: 6 },
      { among: ['ignite'], count: 3 },
    ]);
  });

  it('adds 12 on Lifted, its page’s bug, and 6 where that isn’t so', () => {
    const lifted = [{ status: 'lifted', count: 1 }];
    expect(afflictions(context(), lifted)[0]?.count).toBe(12);
    const six = { ...DEFAULT_ASSUMPTIONS, afflictionsTwiceOnLifted: false };
    expect(afflictions(context(six), lifted)[0]?.count).toBe(6);
  });

  it('adds nothing to a hit that doesn’t fling the enemy, and as likely as one does', () => {
    expect(afflictions(context(), [{ status: 'bleed', count: 1 }])).toEqual([]);
    expect(afflictions(context(), [{ status: 'ragdoll', count: 0.5 }])[0]?.count).toBe(3);
  });

  it('melee afflictions gives a heavy attack that lifts an enemy with 2 Bleed stacks 12 more', () => {
    const HEAVY = attackOf('heavy', {
      damage: { impact: 100 },
      statusChance: 0,
      forcedProcs: [{ status: 'lifted', count: 1 }],
      flags: ['heavy'],
    });
    const AFFLICTIONS = mod('melee-afflictions', [], { hooks: ['arcane.melee-afflictions'] });
    const enemy = { id: 'neutral-dummy', level: 1, steelPath: false, modifiers: [] };
    const scenario = { enemy: { ...enemy, statuses: { bleed: 2 } } };
    const [hit] = measureBuild({ attacks: [HEAVY], modules: [AFFLICTIONS], scenario }).trace;
    expect(hit?.procs).toEqual([
      { status: 'lifted', count: 1 },
      { status: 'bleed', count: 12 },
    ]);
  });
});
