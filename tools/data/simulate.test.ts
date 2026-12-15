import { describe, expect, it } from 'vitest';

import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { simulate } from '#engine/api.ts';
import { firingModes } from '#engine/metrics/firingModes.ts';

import { realLibrary as library, seedWeapons } from './realAttack.ts';

const LANCER = { id: 'lancer', level: 30, steelPath: false, modifiers: [] };

/** A seed weapon's firing mode, unmodded, on the body of a level 30 Lancer for up to 30 s. */
const fightWith = (weaponId: string, attackId: string) => {
  const build = { ...scenario.build, weaponId, attackId, modules: [] };
  const fight = { ...scenario, build, enemy: LANCER, aim: { head: 0, body: 1 }, duration: 30 };
  return simulate(scenarioSchema.parse(fight), library);
};

const modes = seedWeapons.flatMap((weapon) =>
  firingModes(weapon).map((attack) => ({ name: `${weapon.name}, ${attack.name}`, weapon, attack })),
);

describe('every seed weapon, in a fight over time', () => {
  it('kills a level 30 Lancer, unmodded, in this long', () => {
    const lines = modes.map(({ name, weapon, attack }) => {
      const { timeToKill, direct, dot } = fightWith(weapon.id, attack.id);
      const killed = timeToKill === undefined ? 'lives' : `${timeToKill.toFixed(3)} s`;
      return `${name}: ${killed}, ${Math.round(direct)} direct, ${Math.round(dot)} DoT`;
    });
    expect(lines).toMatchInlineSnapshot(`
      [
        "Braton, Normal Attack: 11.714 s, 1933 direct, 65 DoT",
        "Soma Prime, Fully Spooled: 7.666 s, 1878 direct, 142 DoT",
        "Tigris Prime, Normal Attack: 0.500 s, 2559 direct, 0 DoT",
        "Hek, Normal Attack: 3.846 s, 2329 direct, 43 DoT",
        "Felarx, Normal Attack: 0.667 s, 2134 direct, 0 DoT",
        "Phenmor, Normal Attack: 4.667 s, 1821 direct, 213 DoT",
        "Torid, Grenade Impact: 15.100 s, 1306 direct, 729 DoT",
        "Vectis, Normal Attack: 7.000 s, 1949 direct, 157 DoT",
        "Vectis Prime, Normal Attack: 2.825 s, 2361 direct, 45 DoT",
        "Paris, Uncharged Shot: 19.800 s, 2004 direct, 86 DoT",
        "Paris, Charged Shot: 7.400 s, 2216 direct, 47 DoT",
        "Burston, Normal Attack: 8.823 s, 1821 direct, 177 DoT",
        "Amprex, Normal Attack: 6.083 s, 1538 direct, 570 DoT",
        "Penta, Grenade Impact: 7.500 s, 2166 direct, 41 DoT",
        "Nagantaka Prime, Semi-Auto: 4.000 s, 1805 direct, 458 DoT",
        "Nagantaka Prime, Burst Shot: 3.600 s, 1970 direct, 803 DoT",
        "Kohm, Fully Spooled: 3.656 s, 2145 direct, 76 DoT",
        "Kuva Kohm, Fully Spooled: 3.697 s, 2073 direct, 82 DoT",
        "Lex, Normal Attack: 19.469 s, 2008 direct, 41 DoT",
        "Kuva Nukor, Normal Attack: 6.800 s, 2031 direct, 0 DoT",
        "Laetum, Normal Attack: 4.000 s, 1901 direct, 149 DoT",
        "Gram Prime, Normal Attack: 5.000 s, 1765 direct, 382 DoT",
        "Gram Prime, Heavy Attack: 3.450 s, 4229 direct, 458 DoT",
        "Gram Prime, Second Heavy Attack: 3.450 s, 4229 direct, 458 DoT",
        "Gram Prime, Slide Attack: 2.500 s, 2116 direct, 229 DoT",
        "Gram Prime, Slam Attack: 2.500 s, 2898 direct, 0 DoT",
        "Gram Prime, Heavy Slam Attack: 2.500 s, 2898 direct, 29 DoT",
        "Nikana Prime, Normal Attack: 6.481 s, 1667 direct, 501 DoT",
        "Nikana Prime, Heavy Attack: 1.926 s, 2079 direct, 601 DoT",
        "Nikana Prime, Second Heavy Attack: 1.926 s, 2079 direct, 601 DoT",
        "Nikana Prime, Slide Attack: 3.704 s, 2081 direct, 285 DoT",
        "Nikana Prime, Slam Attack: 2.778 s, 2347 direct, 0 DoT",
        "Nikana Prime, Heavy Slam Attack: 2.778 s, 2347 direct, 35 DoT",
        "Orthos Prime, Normal Attack: 5.983 s, 1863 direct, 527 DoT",
        "Orthos Prime, Heavy Attack: 2.655 s, 2773 direct, 157 DoT",
        "Orthos Prime, Second Heavy Attack: 2.655 s, 2773 direct, 157 DoT",
        "Orthos Prime, Slide Attack: 3.419 s, 2320 direct, 315 DoT",
        "Orthos Prime, Slam Attack: 3.419 s, 2140 direct, 39 DoT",
        "Orthos Prime, Heavy Slam Attack: 2.564 s, 2568 direct, 39 DoT",
        "Heat Dagger, Normal Attack: 12.000 s, 1742 direct, 321 DoT",
        "Heat Dagger, Heavy Attack: 3.867 s, 2584 direct, 938 DoT",
        "Heat Dagger, Second Heavy Attack: 3.867 s, 2584 direct, 938 DoT",
        "Heat Dagger, Slide Attack: 6.667 s, 2069 direct, 234 DoT",
        "Heat Dagger, Slam Attack: 3.000 s, 1020 direct, 1175 DoT",
        "Heat Dagger, Heavy Slam Attack: 4.000 s, 1947 direct, 147 DoT",
        "Innodem, Normal Attack: 6.667 s, 1976 direct, 289 DoT",
        "Innodem, Heavy Attack: 2.133 s, 3281 direct, 469 DoT",
        "Innodem, Second Heavy Attack: 2.133 s, 3281 direct, 469 DoT",
        "Innodem, Slide Attack: 4.000 s, 2625 direct, 204 DoT",
        "Innodem, Slam Attack: 2.667 s, 2805 direct, 0 DoT",
        "Innodem, Heavy Slam Attack: 2.667 s, 2805 direct, 28 DoT",
        "Glaive Prime, Normal Attack: 8.000 s, 1700 direct, 525 DoT",
        "Glaive Prime, Slide Attack: 4.000 s, 1846 direct, 261 DoT",
        "Glaive Prime, Throw: 1.600 s, 2158 direct, 419 DoT",
        "Glaive Prime, Charged Throw: 2.384 s, 3044 direct, 778 DoT",
        "Glaive Prime, Slam Attack: 3.200 s, 2130 direct, 0 DoT",
        "Glaive Prime, Heavy Slam Attack: 3.200 s, 2130 direct, 38 DoT",
        "Exalted Umbra Blade, Normal Attack: 4.802 s, 2062 direct, 195 DoT",
        "Exalted Umbra Blade, Heavy Attack: 2.400 s, 2201 direct, 52 DoT",
        "Exalted Umbra Blade, Slide Attack: 2.401 s, 2648 direct, 125 DoT",
        "Exalted Umbra Blade, Slam Attack: 3.601 s, 2448 direct, 0 DoT",
        "Exalted Umbra Blade, Heavy Slam Attack: 3.601 s, 2448 direct, 37 DoT",
      ]
    `);
  });

  it.each(modes.map(({ name, weapon, attack }) => [name, weapon.id, attack.id]))(
    '%s has a series as long as the fight, which adds up to its damage',
    (_name, weaponId, attackId) => {
      const { series, lasted, direct, dot } = fightWith(weaponId, attackId);
      expect(series.direct).toHaveLength(Math.ceil(lasted / series.step - 1e-9));
      expect(series.dot).toHaveLength(series.direct.length);
      expect(series.direct.reduce((sum, damage) => sum + damage, 0)).toBeCloseTo(direct, 6);
      expect(series.dot.reduce((sum, damage) => sum + damage, 0)).toBeCloseTo(dot, 6);
      expect(direct).toBeGreaterThan(0);
    },
  );
});
