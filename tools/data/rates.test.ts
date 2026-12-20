import { describe, expect, it } from 'vitest';

import type { Weapon } from '#data/schema/weapon.ts';

import { realAttack, seedWeapons } from './realAttack.ts';

type Modules = NonNullable<Parameters<typeof realAttack>[2]>['modules'];

const measure = (weaponId: string, attackId: string, modules: Modules = []) =>
  realAttack(weaponId, attackId, { modules });

const describeRates = ({ id, name, attacks }: Weapon) =>
  attacks.map((attack) => {
    const { effectiveFireRate, shotsPerMagazine, shootingProportion } = measure(
      id,
      attack.id,
    ).rates;
    const numbers = [effectiveFireRate, shotsPerMagazine, shootingProportion * 100];
    const [rate, shots, share] = numbers.map((value) => Number(value.toFixed(2)));
    return `${name}, ${attack.name}: ${rate}/s, ${shots} shots, shooting ${share}%`;
  });

describe('the seed weapons', () => {
  it('have an effective fire rate each', () => {
    expect(seedWeapons.flatMap(describeRates)).toMatchInlineSnapshot(`
      [
        "Braton, Normal Attack: 8.75/s, 45 shots, shooting 72%",
        "Soma Prime, Fully Spooled: 15/s, 200 shots, shooting 81.63%",
        "Tigris Prime, Normal Attack: 2/s, 2 shots, shooting 35.71%",
        "Hek, Normal Attack: 2.17/s, 4 shots, shooting 48%",
        "Felarx, Normal Attack: 3/s, 6 shots, shooting 35.09%",
        "Phenmor, Normal Attack: 3/s, 30 shots, shooting 78.13%",
        "Torid, Grenade Impact: 1.5/s, 5 shots, shooting 66.23%",
        "Torid, Poison Cloud: 1/s, Infinity shots, shooting 100%",
        "Vectis, Normal Attack: 1.5/s, 1 shots, shooting 66.67%",
        "Vectis Prime, Normal Attack: 2.67/s, 2 shots, shooting 61.22%",
        "Paris, Uncharged Shot: 1/s, 1 shots, shooting 60.61%",
        "Paris, Charged Shot: 0.87/s, 1 shots, shooting 100%",
        "Burston, Normal Attack: 9.32/s, 45 shots, shooting 70.72%",
        "Amprex, Normal Attack: 12/s, 200 shots, shooting 86.51%",
        "Penta, Grenade Impact: 1/s, 5 shots, shooting 66.67%",
        "Penta, Grenade Detonation: 1/s, Infinity shots, shooting 100%",
        "Nagantaka Prime, Semi-Auto: 2.5/s, 11 shots, shooting 65.67%",
        "Nagantaka Prime, Burst Shot: 8.46/s, 11 shots, shooting 36.11%",
        "Kohm, Fully Spooled: 3.67/s, 61.25 shots, shooting 89.3%",
        "Kuva Kohm, Fully Spooled: 4.17/s, 52.25 shots, shooting 86.24%",
        "Lex, Normal Attack: 1.08/s, 6 shots, shooting 70.21%",
        "Kuva Nukor, Normal Attack: 10/s, 154 shots, shooting 88.51%",
        "Laetum, Normal Attack: 2.5/s, 12 shots, shooting 70.59%",
        "Gram Prime, Normal Attack: 0.8/s, Infinity shots, shooting 100%",
        "Gram Prime, Heavy Attack: 0.43/s, Infinity shots, shooting 100%",
        "Gram Prime, Second Heavy Attack: 0.43/s, Infinity shots, shooting 100%",
        "Gram Prime, Slide Attack: 0.8/s, Infinity shots, shooting 100%",
        "Gram Prime, Slam Attack: 0.8/s, Infinity shots, shooting 100%",
        "Gram Prime, Heavy Slam Attack: 0.8/s, Infinity shots, shooting 100%",
        "Nikana Prime, Normal Attack: 1.08/s, Infinity shots, shooting 100%",
        "Nikana Prime, Heavy Attack: 0.7/s, Infinity shots, shooting 100%",
        "Nikana Prime, Second Heavy Attack: 0.7/s, Infinity shots, shooting 100%",
        "Nikana Prime, Slide Attack: 1.08/s, Infinity shots, shooting 100%",
        "Nikana Prime, Slam Attack: 1.08/s, Infinity shots, shooting 100%",
        "Nikana Prime, Heavy Slam Attack: 1.08/s, Infinity shots, shooting 100%",
        "Orthos Prime, Normal Attack: 1.17/s, Infinity shots, shooting 100%",
        "Orthos Prime, Heavy Attack: 0.57/s, Infinity shots, shooting 100%",
        "Orthos Prime, Second Heavy Attack: 0.57/s, Infinity shots, shooting 100%",
        "Orthos Prime, Slide Attack: 1.17/s, Infinity shots, shooting 100%",
        "Orthos Prime, Slam Attack: 1.17/s, Infinity shots, shooting 100%",
        "Orthos Prime, Heavy Slam Attack: 1.17/s, Infinity shots, shooting 100%",
        "Heat Dagger, Normal Attack: 0.75/s, Infinity shots, shooting 100%",
        "Heat Dagger, Heavy Attack: 0.58/s, Infinity shots, shooting 100%",
        "Heat Dagger, Heavy Attack Second Hit: 0.75/s, Infinity shots, shooting 100%",
        "Heat Dagger, Second Heavy Attack: 0.58/s, Infinity shots, shooting 100%",
        "Heat Dagger, Second Heavy Attack Second Hit: 0.75/s, Infinity shots, shooting 100%",
        "Heat Dagger, Slide Attack: 0.75/s, Infinity shots, shooting 100%",
        "Heat Dagger, Slam Attack: 0.75/s, Infinity shots, shooting 100%",
        "Heat Dagger, Heavy Slam Attack: 0.75/s, Infinity shots, shooting 100%",
        "Innodem, Normal Attack: 0.75/s, Infinity shots, shooting 100%",
        "Innodem, Heavy Attack: 0.58/s, Infinity shots, shooting 100%",
        "Innodem, Heavy Attack Second Hit: 0.75/s, Infinity shots, shooting 100%",
        "Innodem, Second Heavy Attack: 0.58/s, Infinity shots, shooting 100%",
        "Innodem, Second Heavy Attack Second Hit: 0.75/s, Infinity shots, shooting 100%",
        "Innodem, Slide Attack: 0.75/s, Infinity shots, shooting 100%",
        "Innodem, Slam Attack: 0.75/s, Infinity shots, shooting 100%",
        "Innodem, Heavy Slam Attack: 0.75/s, Infinity shots, shooting 100%",
        "Glaive Prime, Normal Attack: 1.25/s, Infinity shots, shooting 100%",
        "Glaive Prime, Slide Attack: 1.25/s, Infinity shots, shooting 100%",
        "Glaive Prime, Throw: 1.25/s, Infinity shots, shooting 100%",
        "Glaive Prime, Throw Bounce Explosion: 1.25/s, Infinity shots, shooting 100%",
        "Glaive Prime, Throw Recall Explosion: 1.25/s, Infinity shots, shooting 100%",
        "Glaive Prime, Charged Throw: 0.84/s, Infinity shots, shooting 100%",
        "Glaive Prime, Charged Throw Bounce Explosion: 0.84/s, Infinity shots, shooting 100%",
        "Glaive Prime, Charged Throw Recall Explosion: 0.84/s, Infinity shots, shooting 100%",
        "Glaive Prime, Slam Attack: 1.25/s, Infinity shots, shooting 100%",
        "Glaive Prime, Heavy Slam Attack: 1.25/s, Infinity shots, shooting 100%",
        "Exalted Umbra Blade, Normal Attack: 0.83/s, Infinity shots, shooting 100%",
        "Exalted Umbra Blade, Energy Wave: 0.83/s, Infinity shots, shooting 100%",
        "Exalted Umbra Blade, Heavy Attack: 0.56/s, Infinity shots, shooting 100%",
        "Exalted Umbra Blade, Slide Attack: 0.83/s, Infinity shots, shooting 100%",
        "Exalted Umbra Blade, Slide Energy Wave: 0.83/s, Infinity shots, shooting 100%",
        "Exalted Umbra Blade, Slam Attack: 0.83/s, Infinity shots, shooting 100%",
        "Exalted Umbra Blade, Heavy Slam Attack: 0.83/s, Infinity shots, shooting 100%",
      ]
    `);
  });
});

describe('mods on real weapons', () => {
  it('Soma Prime with Point Strike has 75% crit chance', () => {
    const { critChance } = measure('soma-prime', 'normal', ['point-strike']).stats;
    expect(critChance.value).toBeCloseTo(0.75, 12);
  });

  it('Speed Trigger counts twice on Nagantaka Prime, which fires like a bow', () => {
    const { fireRate } = measure('nagantaka-prime', 'semi-auto', ['speed-trigger']).stats;
    expect(fireRate.value).toBeCloseTo(2.5 * 2.2, 12);
  });
});
