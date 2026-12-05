import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { add, mod } from '@/testing/build';
import { attackOf, measureBuild } from '@/testing/metrics';

/** A melee weapon whose combo lasts 5 s. */
const MELEE = {
  range: 2.9,
  comboDuration: 5,
  followThrough: 0.6,
  slideDamage: 600,
  stanceClass: 'heavy-blade',
};

/** Paracesis's 222, and its heavy attack, 6x as a heavy blade's, after a 1.1 s wind-up. */
const NORMAL = attackOf('normal', { damage: { impact: 222 }, fireRate: 1 });
const HEAVY = attackOf('heavy', {
  damage: { impact: 1332 },
  trigger: 'charge',
  chargeTime: 1.1,
  afterCharge: 'fireDelay',
  fireRate: 1,
  forcedProcs: [{ status: 'bleed', count: 1 }],
  flags: ['heavy'],
});

const PRESSURE_POINT = mod('pressure-point', [add('damage.base', 1.2)]);
const FEVER_STRIKE = mod('fever-strike', [add('damage.element.toxin', 0.9)]);

/** Each attack's metrics at a combo count. */
const metricsAt = (combo: number, modules: readonly { readonly id: string }[] = []) =>
  measureBuild({
    attacks: [NORMAL, HEAVY],
    weaponChange: { melee: MELEE },
    modules,
    build: { combo },
  }).byAttack;

const attackAt = (combo: number, id: string) =>
  must(
    metricsAt(combo).find(({ attackId }) => attackId === id),
    'The weapon has the attack',
  );

describe('a heavy attack (the wiki’s Melee page)', () => {
  it('deals its class’s multiple of the normal attack, times the combo: Paracesis at 7x, 6 × 7', () => {
    const modules = [PRESSURE_POINT, FEVER_STRIKE];
    const [normal, heavy] = metricsAt(120, modules);
    expect((heavy?.perShot ?? 0) / (normal?.perShot ?? 1)).toBeCloseTo(6 * 7, 9);
  });

  it('names the combo multiplier as a factor of its own', () => {
    const [shot] = attackAt(120, 'heavy').shots;
    const factor = shot?.shot.hits[0]?.hit.trace.factors.find(({ name }) => name === 'combo');
    expect(factor?.value).toBe(7);
  });

  it('is at 1x without a combo, and a normal attack never takes it', () => {
    expect(attackAt(0, 'heavy').perShot).toBeCloseTo(1332, 9);
    const [shot] = attackAt(120, 'normal').shots;
    const names = shot?.shot.hits[0]?.hit.trace.factors.map(({ name }) => name);
    expect(names).not.toContain('combo');
  });

  it('keeps the combo in its procs’ seed: a Bleed’s at 7x is 7 times its seed at 1x', () => {
    const seedAt = (combo: number) =>
      attackAt(combo, 'heavy').shots[0]?.shot.hits[0]?.hit.trace.dots[0]?.seed ?? 0;
    expect(seedAt(120) / seedAt(0)).toBeCloseTo(7, 12);
  });

  it('winds up faster with wind-up speed, and not with attack speed', () => {
    const windUp = (...effects: readonly object[]) => {
      const modules = [mod('speed', effects)];
      const metrics = metricsAt(0, modules).find(({ attackId }) => attackId === 'heavy');
      return metrics?.stats.chargeTime?.value;
    };
    expect(windUp(add('heavy.windUp', 1))).toBeCloseTo(0.55, 12);
    expect(windUp(add('fireRate', 1))).toBeCloseTo(1.1, 12);
  });
});
