import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import type { HitTrace } from '@/trace/hitTrace';
import { add, mod } from '@/testing/build';
import { loadoutOf } from '@/testing/hit';
import { AOE, BLAST, GRENADE, attackOf, simulateBuild } from '@/testing/metrics';

import { buildAttack } from './buildAttack';
import { quantizeCritMultiplier } from './stats/critMultiplier';

type Setup = Parameters<typeof loadoutOf>[0];

/** The first attack of the test rifle, built. */
const built = (setup: Setup) => {
  const loadout = loadoutOf(setup);
  return buildAttack(loadout, must(loadout.weapon.attacks[0], 'An attack'));
};

const ON = { conditionals: { all: 'on', overrides: [] } };
const OFF = { conditionals: { all: 'off', overrides: [] } };

/** Each shot's damage in a fight, its hits weighted by their share. */
const shotsOf = ({ trace }: { readonly trace: readonly HitTrace[] }) => {
  const byTime = new Map<number, number>();
  for (const { t, perType, share = 1 } of trace) {
    const dealt = [...perType.values()].reduce((sum, value) => sum + value, 0);
    byTime.set(t, (byTime.get(t) ?? 0) + dealt * share);
  }
  return [...byTime.values()];
};

/** Melee Doughty at rank 5 (its wiki page). */
const DOUGHTY = mod('melee-doughty', [
  add('crit.damageFlat', { value: 10, times: ['statusChanceOf:puncture'], max: 50 }, { op: 'ADD' }),
]);

describe('Melee Doughty (the wiki’s page, ABA-313)', () => {
  /** The test rifle's 2x, in the game's 12 bits. */
  const QUANTIZED_2X = quantizeCritMultiplier(2);

  it('gives the wiki’s example +9.7x: 119 Puncture at +120% of 312.8 damage, 20% status at +480%', () => {
    const { stats } = built({
      modules: [
        DOUGHTY,
        mod('piercing', [add('damage.ips.puncture', 1.2)]),
        mod('status', [add('status.chance', 4.8)]),
      ],
      attack: { damage: { puncture: 119, slash: 51 }, statusChance: 0.2 },
    });
    expect(stats.critMultiplier.value - QUANTIZED_2X).toBeCloseTo(9.7087, 4);
  });

  it('gives nothing to an attack without Puncture', () => {
    const { stats } = built({ modules: [DOUGHTY], attack: { damage: { slash: 100 } } });
    expect(stats.critMultiplier.value).toBe(QUANTIZED_2X);
  });

  it('stops at +50x', () => {
    const attack = { damage: { puncture: 100 }, statusChance: 6 };
    expect(built({ modules: [DOUGHTY], attack }).stats.critMultiplier.value).toBe(
      QUANTIZED_2X + 50,
    );
  });
});

/** Primary Plated Round at rank 5: 15% × √(5 × magazine) (its wiki page). */
const PLATED_ROUND = mod('primary-plated-round', [
  add(
    'damage.base',
    { value: 0.3354101966, times: ['magazine'], power: 0.5 },
    {
      filter: { exceptTags: ['bow'] },
      condition: {
        trigger: 'onReload',
        target: 'self',
        stacks: { max: 1, perTrigger: 1, decay: 'all', duration: 10 },
      },
    },
  ),
]);

describe('Primary Plated Round (the wiki’s page, ABA-313)', () => {
  /** The test rifle's base damage is 100. */
  const multiplier = (setup: Setup) =>
    built({ build: ON, ...setup }).composition.moddedBase.value / 100;

  it('adds 225% at 45 rounds: 15% × √225', () => {
    expect(multiplier({ modules: [PLATED_ROUND] })).toBeCloseTo(3.25, 9);
  });

  it.each([
    [1, 0.3354],
    [5, 0.75],
    [36, 2.0125],
    [80, 3],
    [300, 5.8095],
  ])('adds the wiki table’s bonus at %i rounds: +%f', (magazine, bonus) => {
    const weaponChange = {
      ammo: { magazine, maxAmmo: 540, reloadStyle: 'magazine', reloadTime: 2 },
    };
    expect(multiplier({ modules: [PLATED_ROUND], weaponChange }) - 1).toBeCloseTo(bonus, 4);
  });

  it('reads the modded magazine: 58 rounds with Magazine Warp', () => {
    const warp = mod('magazine-warp', [add('magazine', 0.3)]);
    expect(multiplier({ modules: [PLATED_ROUND, warp] })).toBeCloseTo(1 + 0.15 * Math.sqrt(290), 9);
  });

  it('gives a bow nothing', () => {
    const weaponChange = { class: ['bow'] };
    expect(multiplier({ modules: [PLATED_ROUND], weaponChange })).toBe(1);
  });

  it('comes on in a fight once the magazine is reloaded', () => {
    const fight = (modules: readonly { readonly id: string }[]) =>
      shotsOf(simulateBuild({ modules, build: OFF, scenario: { duration: 8 } }));
    const plain = fight([]);
    const gains = fight([PLATED_ROUND]).map((dealt, shot) => dealt / must(plain[shot], 'A shot'));
    expect(gains[0]).toBeCloseTo(1, 9);
    expect(gains[44]).toBeCloseTo(1, 9);
    expect(gains[45]).toBeCloseTo(3.25, 9);
    expect(gains.at(-1)).toBeCloseTo(3.25, 9);
  });
});

/** Primary Compression at rank 5, while aiming (its wiki page). */
const aiming = {
  condition: { trigger: 'whileAiming', target: 'self' },
  filter: { exceptTags: ['continuous'] },
};
const COMPRESSION = mod('primary-compression', [
  add('aoeRadius', -0.8, { op: 'MULTIPLY', ...aiming }),
  add(
    'damage.final.compression',
    { value: 4, times: ['aoeRadius'] },
    { op: 'MULTIPLY', ...aiming },
  ),
  add('ammoEfficiency', { value: 0.22, times: ['aoeRadius'] }, { op: 'ADD', ...aiming }),
]);

describe('Primary Compression (the wiki’s page, ABA-313)', () => {
  const compressed = (setup: Setup) => {
    const { totals, stats } = built({ modules: [COMPRESSION], build: { aiming: true }, ...setup });
    return {
      radius: stats.aoeRadius?.value,
      damage: totals.get('damage.final.compression')?.multiply ?? 1,
      ammoEfficiency: stats.ammoEfficiency.value,
    };
  };
  const BLASTING = { attack: BLAST };

  it('gives the Acceltra’s 4 m explosion x0.2 radius, +320% damage and +17.6% ammo efficiency', () => {
    const { radius = 0, damage, ammoEfficiency } = compressed(BLASTING);
    expect(radius).toBeCloseTo(0.8, 9);
    expect(damage).toBeCloseTo(4.2, 9);
    expect(ammoEfficiency).toBeCloseTo(0.176, 9);
  });

  it('reads the modded radius: +60% loses 5.12 m', () => {
    const firestorm = mod('firestorm', [add('aoeRadius', 0.6)]);
    const { damage } = compressed({ ...BLASTING, modules: [COMPRESSION, firestorm] });
    expect(damage).toBeCloseTo(6.12, 9);
  });

  it('gives the direct hit of a shot whose projectile explodes the same', () => {
    const { damage } = compressed({ weaponChange: { attacks: [GRENADE, BLAST] } });
    expect(damage).toBeCloseTo(4.2, 9);
  });

  it('gives nothing from the hip, to an attack with no explosion, or to a beam', () => {
    expect(compressed({ ...BLASTING, build: {} }).damage).toBe(1);
    expect(compressed({ attack: attackOf('plain') }).damage).toBe(1);
    const beam = { rampStartPct: 1, rampTime: 1, decayDelay: 0, decayTime: 0 };
    const continuous = { ...BLAST, shotType: 'continuous', aoe: AOE, beam };
    expect(compressed({ attack: continuous }).damage).toBe(1);
  });
});
