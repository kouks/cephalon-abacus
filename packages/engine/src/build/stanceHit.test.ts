import { describe, expect, it } from 'vitest';

import type { Attack } from '@abacus/data/schema/attack';
import { attackSchema } from '@abacus/data/schema/attack';
import { weaponSchema } from '@abacus/data/schema/weapon';
import { must } from '@abacus/data/assert';
import { attack, weapon } from '@abacus/data/testing/fixtures';

import { DEFAULT_ASSUMPTIONS } from '@/assumptions';
import { seedOf } from '@/resolve/dot/seed';
import type { Factor } from '@/trace/hitTrace';

import { stanceAttackOf, stanceBonuses } from './stanceHit';

const knocks: Attack = attackSchema.parse({
  ...attack,
  forcedProcs: [{ status: 'knockback', count: 1 }],
});

/** An area slam of 600 Impact that forces Knockback. */
const SLAM = { ...attack, id: 'slam', damage: { impact: 600 }, shotType: 'aoe', comboPoints: 2 };
const MELEE = { range: 2.9, comboDuration: 5, followThrough: 0.6, stanceClass: 'heavy-blade' };
/** An energy wave, as Exalted Blade's. */
const WAVE = { ...attack, id: 'wave', damage: { slash: 250 } };
const blade = weaponSchema.parse({
  ...weapon,
  slot: 'melee',
  class: ['heavy-blade'],
  melee: { ...MELEE, slam: 'slam', ranged: 'wave' },
  attacks: [
    { ...attack, linkedAttacks: ['wave'] },
    { ...SLAM, aoe: { radius: 8, centerPct: 1, edgePct: 0.5, losRequired: false } },
    WAVE,
  ],
});

describe('a stance hit as the firing mode’s attack (BIBLE §12)', () => {
  it('lands as many times as it says, with the attack’s forced procs and its own', () => {
    const hit = { multiplier: 2, count: 3, forcedProcs: [{ status: 'bleed', count: 1 }] };
    const { multishot, forcedProcs } = stanceAttackOf(knocks, hit, blade);
    expect([multishot, forcedProcs?.map(({ status }) => status)]).toEqual([
      3,
      ['knockback', 'bleed'],
    ]);
  });

  it('adds its multiplier in combo points, rounded (the wiki’s calcTotalComboGain)', () => {
    const points = [0, 0.4, 0.5, 2.5, 3].map(
      (multiplier) => stanceAttackOf(knocks, { multiplier, count: 1 }, blade).comboPoints,
    );
    expect(points).toEqual([0, 0, 1, 3, 3]);
  });

  it('is the weapon’s slam attack at the weapon’s damage for a slam, with no combo points (T-79)', () => {
    const hit = { multiplier: 1, count: 1, kind: 'slam' as const };
    const { id, damage, comboPoints } = stanceAttackOf(knocks, hit, blade);
    expect([id, damage, comboPoints]).toEqual(['slam', { impact: 300 }, 0]);
    const unnamed = weaponSchema.parse({ ...blade, melee: MELEE });
    expect(stanceAttackOf(knocks, hit, unnamed).id).toBe('normal');
  });

  it('is the weapon’s wave for a ranged hit, which adds its own point (T-64)', () => {
    const hit = { multiplier: 3, count: 1, kind: 'ranged' as const };
    const { id, comboPoints } = stanceAttackOf(knocks, hit, blade);
    expect([id, comboPoints]).toEqual(['wave', 1]);
  });

  it('is the attack it names in a weapon’s own combo, whole, at that attack’s points (ABA-448)', () => {
    const tremor = { ...attack, id: 'tremor', damage: { impact: 600 } };
    const own = weaponSchema.parse({
      ...blade,
      attacks: [...blade.attacks, { ...tremor, id: 'shockwave', comboPoints: 4 }, tremor],
    });
    const slam = { multiplier: 0.5, count: 1, kind: 'slam' as const, attack: 'shockwave' };
    const { id, damage, comboPoints } = stanceAttackOf(knocks, slam, own);
    expect([id, damage, comboPoints]).toEqual(['shockwave', { impact: 600 }, 4]);
    expect(stanceAttackOf(knocks, { ...slam, attack: 'tremor' }, own).comboPoints).toBe(0);
    const wave = { ...slam, kind: 'ranged' as const, attack: 'wave' };
    expect(stanceAttackOf(knocks, wave, own).comboPoints).toBe(1);
    // No bonus to base damage reaches a slam, named or not (T-103, the Korumm's page).
    expect(stanceAttackOf(knocks, slam, own).flags).toContain('stanceSlam');
    expect(stanceAttackOf(knocks, wave, own).flags ?? []).not.toContain('stanceSlam');
  });

  it('sets off nothing: the wave the firing mode sets off is the stance’s other hits', () => {
    const swing = must(blade.attacks[0], 'The normal attack');
    expect(stanceAttackOf(swing, { multiplier: 3, count: 1 }, blade).linkedAttacks).toEqual([]);
  });
});

describe('a stance hit’s physical multipliers', () => {
  const source = { id: 'cleaving-whirlwind', name: 'Cleaving Whirlwind' };

  it('are bonuses to their types, multiplied with physical mods', () => {
    const hit = { multiplier: 4, count: 1, physical: { slash: 1.25, puncture: 2 } };
    expect(stanceBonuses(hit, source)).toEqual([
      { source, bucket: 'damage.ips.puncture', op: 'MULTIPLY', value: 1 },
      { source, bucket: 'damage.ips.slash', op: 'MULTIPLY', value: 0.25 },
    ]);
    expect(stanceBonuses({ multiplier: 3, count: 1 }, source)).toEqual([]);
    expect(stanceBonuses(undefined, source)).toEqual([]);
  });
});

describe('a stance hit’s DoT seed', () => {
  const factors: readonly Factor[] = [
    { name: 'base', value: 100, effects: [] },
    { name: 'share', type: 'slash', value: 0.5, effects: [] },
    { name: 'stance', value: 3, effects: [] },
  ];

  it('keeps its multiplier, not its physical multipliers, which are in its shares', () => {
    expect(seedOf(factors, DEFAULT_ASSUMPTIONS)).toBe(300);
  });
});
