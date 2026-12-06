import { describe, expect, it } from 'vitest';

import type { Attack } from '@abacus/data/schema/attack';
import { attackSchema } from '@abacus/data/schema/attack';
import { attack } from '@abacus/data/testing/fixtures';

import { DEFAULT_ASSUMPTIONS } from '@/assumptions';
import { seedOf } from '@/resolve/dot/seed';
import type { Factor } from '@/trace/hitTrace';

import { stanceAttackOf } from './stanceHit';

const knocks: Attack = attackSchema.parse({
  ...attack,
  forcedProcs: [{ status: 'knockback', count: 1 }],
});

describe('a stance hit as the firing mode’s attack (BIBLE §12)', () => {
  it('lands as many times as it says, with the attack’s forced procs and its own', () => {
    const hit = { multiplier: 2, count: 3, forcedProcs: [{ status: 'bleed', count: 1 }] };
    const { multishot, forcedProcs } = stanceAttackOf(knocks, hit);
    expect([multishot, forcedProcs?.map(({ status }) => status)]).toEqual([
      3,
      ['knockback', 'bleed'],
    ]);
  });

  it('adds its multiplier in combo points, rounded (the wiki’s calcTotalComboGain)', () => {
    const points = [0, 0.4, 0.5, 2.5, 3].map(
      (multiplier) => stanceAttackOf(knocks, { multiplier, count: 1 }).comboPoints,
    );
    expect(points).toEqual([0, 0, 1, 3, 3]);
  });
});

describe('a stance hit’s DoT seed', () => {
  const factors: readonly Factor[] = [
    { name: 'base', value: 100, effects: [] },
    { name: 'stance', value: 3, effects: [] },
    { name: 'stancePhysical', type: 'slash', value: 1.25, effects: [] },
  ];

  it('keeps its multiplier, not its physical multipliers, which act as physical mods', () => {
    expect(seedOf(factors, DEFAULT_ASSUMPTIONS)).toBe(300);
  });
});
