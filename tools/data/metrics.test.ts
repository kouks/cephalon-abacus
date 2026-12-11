import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import type { Warning } from '#engine/build/types.ts';
import { buildMetrics } from '#engine/metrics/buildMetrics.ts';

import { realLibrary as library, seedWeapons } from './realAttack.ts';

const metricsOf = (weaponId: string, change: object = {}, mods: readonly string[] = []) => {
  const modules = mods.map((moduleId) => ({ moduleId }));
  const build = { ...scenario.build, weaponId, modules };
  const enemy = { ...scenario.enemy, id: 'neutral-dummy' };
  const aim = { head: 0, body: 1 };
  const parsed = scenarioSchema.parse({ ...scenario, build, enemy, aim, ...change });
  return buildMetrics(parsed, library);
};

const modeOf = (weaponId: string, attackId: string) =>
  must(
    metricsOf(weaponId).byAttack.find((entry) => entry.attackId === attackId),
    `No firing mode "${attackId}"`,
  );

/** A base crit multiplier as the game stores it. */
const stored = (multiplier: number) => (Math.round((multiplier * 4095) / 32) * 32) / 4095;

type Crit = readonly [chance: number, multiplier: number];

const mean = (white: number, [chance, multiplier]: Crit) =>
  white * (1 + chance * (stored(multiplier) - 1));

/** Per shot, shots per second, shots per magazine, reload, shots carried. */
type Expected = readonly [number, number, number, number, number];

/** Worked out by hand from the weapons' base stats: one case per trigger, and more. */
const CASES: readonly (readonly [trigger: string, weapon: string, attack: string, Expected])[] = [
  ['auto', 'braton', 'normal', [mean(24.75, [0.12, 1.6]), 8.75, 45, 2, 585]],
  ['autoSpool', 'soma-prime', 'normal', [mean(12, [0.3, 3]), 15, 200, 3, 1000]],
  ['duplex', 'tigris-prime', 'normal', [8 * mean(195, [0.1, 2]), 2, 2, 1.8, 122]],
  ['semi', 'lex', 'normal', [mean(130, [0.2, 2]), 1.083333, 6, 2.35, 216]],
  ['semi', 'nagantaka-prime', 'semi-auto', [mean(173, [0.25, 2.3]), 2.5, 11, 2.3, 551]],
  ['burst', 'burston', 'normal', [mean(30.9375, [0.06, 1.6]), 3 / 0.322, 45, 2, 585]],
  ['held', 'amprex', 'normal', [mean(22, [0.32, 2.2]), 12, 200, 2.6, 1600]],
  ['held', 'kuva-nukor', 'normal', [mean(33.6, [0.07, 5]), 10, 154, 2, 574]],
  ['active', 'penta', 'grenade-impact', [mean(425, [0.1, 2]), 1, 5, 2.5, 25]],
];

describe('unmodded metrics', () => {
  it.each(CASES)('%s: %s, %s', (...[, weapon, attack, expected]) => {
    const [perShot, rate, shots, reload, carried] = expected;
    const metrics = modeOf(weapon, attack);
    expect(metrics.perShot).toBeCloseTo(perShot, 6);
    expect(metrics.burstDps).toBeCloseTo(perShot * rate, 4);
    expect(metrics.sustainedDps).toBeCloseTo((perShot * rate * shots) / (shots + rate * reload), 4);
    expect(metrics.lifetimeDamage).toBeCloseTo(perShot * carried, 3);
  });

  it('charge: Paris reloads as it charges', () => {
    const { perShot, burstDps, sustainedDps, lifetimeDamage } = modeOf('paris', 'charged');
    expect(perShot).toBeCloseTo(mean(330, [0.3, 2]), 6);
    expect(burstDps).toBeCloseTo(perShot / (0.5 + 0.65), 6);
    expect(sustainedDps).toBeCloseTo(burstDps, 9);
    expect(lifetimeDamage).toBeCloseTo(perShot * 73, 6);
  });

  it('semi: Vectis Prime’s reload hides its last delay', () => {
    const { perShot, burstDps, sustainedDps } = modeOf('vectis-prime', 'normal');
    expect(perShot).toBeCloseTo(mean(350, [0.3, 2]), 6);
    expect(burstDps).toBeCloseTo(perShot * 2.666667, 6);
    expect(sustainedDps).toBeCloseTo(burstDps * (2 / (1 + 2.666667 * 0.85)), 6);
  });
});

const describeWarning = (warning: Warning) =>
  warning.code === 'leftOut' ? `${warning.attackId} ${warning.what}` : warning.code;

describe('every seed weapon', () => {
  it.each(seedWeapons.map(({ id }) => id))('%s has four metrics and a trace', (weaponId) => {
    const metrics = metricsOf(weaponId, { aim: { head: 0.5, body: 0.5 } });
    const { perShot, burstDps, sustainedDps, lifetimeDamage, trace } = metrics;
    for (const value of [perShot, burstDps, sustainedDps, lifetimeDamage]) {
      expect(value).toBeGreaterThan(0);
    }
    for (const value of [perShot, burstDps, sustainedDps]) {
      expect(Number.isFinite(value)).toBe(true);
    }
    const hasAmmo = library.weapons.get(weaponId)?.ammo !== undefined;
    expect(Number.isFinite(lifetimeDamage)).toBe(hasAmmo);
    expect(sustainedDps).toBeLessThanOrEqual(burstDps);
    expect(trace.length).toBeGreaterThanOrEqual(2);
  });

  it('says what its numbers leave out', () => {
    const lines = seedWeapons
      .map(({ id }) => id)
      .map((weaponId) => {
        const { warnings } = metricsOf(weaponId);
        return `${weaponId}: ${warnings.map(describeWarning).join(', ')}`;
      });
    expect(lines).toMatchInlineSnapshot(`
      [
        "braton: incarnon-form incarnonCharge, incarnon-form-aoe incarnonCharge",
        "soma-prime: normal spoolUp, incarnon-form spoolUp, incarnon-form incarnonCharge",
        "tigris-prime: ",
        "hek: ",
        "felarx: incarnon-form incarnonCharge",
        "phenmor: incarnon-form incarnonCharge",
        "torid: incarnon-form incarnonCharge",
        "vectis: incarnon-form incarnonCharge, incarnon-form-headshot-aoe incarnonCharge, incarnon-form-embed-aoe incarnonCharge",
        "vectis-prime: incarnon-form incarnonCharge, incarnon-form-headshot-aoe incarnonCharge, incarnon-form-embed-aoe incarnonCharge",
        "paris: incarnon-form-charged-shot incarnonCharge, incarnon-form-charged-shot mergedStacks",
        "burston: incarnon-form incarnonCharge, incarnon-form-radial-attack incarnonCharge, incarnon-form mergedStacks",
        "amprex: normal beamRamp",
        "penta: ",
        "nagantaka-prime: ",
        "kohm: normal spoolUp",
        "kuva-kohm: normal spoolUp",
        "lex: incarnon-form incarnonCharge",
        "kuva-nukor: normal beamRamp",
        "laetum: incarnon-form incarnonCharge, auto-radial-attack incarnonCharge",
        "gram-prime: ",
        "nikana-prime: ",
        "orthos-prime: ",
        "heat-dagger: normal mergedStacks, heavy mergedStacks, slide mergedStacks, slam mergedStacks, heavy-slam mergedStacks",
        "innodem: dagger-projectile incarnonCharge",
        "glaive-prime: ",
        "exalted-umbra-blade: ",
      ]
    `);
  });
});

it('Penta’s explosion gets no headshot', () => {
  const grenade = 3 * 75 * (1 + 0.1 * (2 * stored(2) - 1));
  const { perShot } = metricsOf('penta', { aim: { head: 1, body: 0 } });
  expect(perShot).toBeCloseTo(grenade + mean(350, [0.1, 2]), 6);
});

describe('Penta, landing beside the target', () => {
  const explosion = mean(350, [0.1, 2]);

  const shareAt = (missBy: number, mods: readonly string[] = []) => {
    const { perShot } = metricsOf('penta', { aim: { head: 0, body: 1, missBy } }, mods);
    return Number((perShot / explosion).toFixed(9));
  };

  it('deals half of its explosion at 3 m, less and less up to 4 m, and nothing beyond', () => {
    expect([3, 3.84, 3.99, 4, 4.01].map((metres) => shareAt(metres))).toEqual([
      0.5, 0.2, 0.05, 0, 0,
    ]);
  });

  it('deals more of it, and further out, with Firestorm', () => {
    const shares = [3.72, 4.91, 4.96].map((metres) => shareAt(metres, ['firestorm']));
    expect(shares).toEqual([0.5, 0.100402416, 0]);
    expect([4.32, 5.77].map((metres) => shareAt(metres, ['primed-firestorm']))).toEqual([0.5, 0]);
  });
});

const tigrisAt = (distance: number, mods: readonly string[] = []) => {
  const { perShot } = metricsOf('tigris-prime', { distance }, mods);
  return Number((perShot / (8 * mean(195, [0.1, 2]))).toFixed(9));
};

describe('Tigris Prime', () => {
  it('loses damage from 10 m on, down to 51.28%', () => {
    const shares = [10, 12.5, 15, 30].map((distance) => tigrisAt(distance));
    expect(shares).toEqual([1, 0.75, 0.5128, 0.5128]);
  });

  it('loses it from 14 m on with Fatal Acceleration', () => {
    const shares = [14, 17.5, 21, 28].map((distance) => tigrisAt(distance, ['fatal-acceleration']));
    expect(shares).toEqual([1, 0.75, 0.5128, 0.5128]);
  });
});

/** Where a weapon still deals damage, of these metres. */
const reached = (weaponId: string, metres: readonly number[], mods: readonly string[] = []) =>
  metres.filter((distance) => metricsOf(weaponId, { distance }, mods).perShot > 0);

describe('range', () => {
  it('lets Amprex hit at 18 m, and not from there on: it stops as the waypoint turns to 19', () => {
    expect(reached('amprex', [10, 18, 18.01, 19, 30])).toEqual([10, 18]);
    const full = metricsOf('amprex', { distance: 10 }).perShot;
    expect(metricsOf('amprex', { distance: 18 }).perShot).toBe(full);
  });

  it('of beams is longer with Sinister Reach and Ruinous Extension', () => {
    expect(reached('amprex', [30, 30.01], ['sinister-reach'])).toEqual([30]);
    expect(reached('kuva-nukor', [29, 37, 37.01])).toEqual([29]);
    expect(reached('kuva-nukor', [29, 37, 37.01], ['ruinous-extension'])).toEqual([29, 37]);
  });

  it('is 300 m for other hitscan weapons, 1000 m for snipers, and none for projectiles', () => {
    expect(reached('braton', [300, 301, 1000])).toEqual([300]);
    expect(reached('vectis', [300, 1000, 1001])).toEqual([300, 1000]);
    expect(reached('paris', [300, 1001])).toEqual([300, 1001]);
    expect(reached('penta', [300, 1001])).toEqual([300, 1001]);
  });
});
