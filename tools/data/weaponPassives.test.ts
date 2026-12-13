import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { buildMetrics } from '#engine/metrics/buildMetrics.ts';

import { realLibrary as library } from './realAttack.ts';

type Switches = 'on' | 'off';

/** A weapon's first attack at the body of a level 1 Lancer, its switches all on or all off. */
const attackOf = (weaponId: string, modules: readonly string[], all: Switches) => {
  const equipped = modules.map((moduleId) => ({ moduleId }));
  const conditionals = { all, overrides: [] };
  const metrics = buildMetrics(
    scenarioSchema.parse({
      ...scenario,
      build: { ...scenario.build, weaponId, modules: equipped, conditionals },
      enemy: { ...scenario.enemy, id: 'lancer', level: 1 },
      aim: { head: 0, body: 1 },
    }),
    library,
  );
  return must(metrics.byAttack[0], 'An attack');
};

const fireRateOf = (weaponId: string, modules: readonly string[], all: Switches = 'on') =>
  attackOf(weaponId, modules, all).stats.fireRate.value;

const typesOf = (weaponId: string, modules: readonly string[], all: Switches) =>
  [...attackOf(weaponId, modules, all).composition.types.keys()].sort();

describe('the weapon passives that raise fire rate (ABA-345)', () => {
  it("Dual Toxocyst's Frenzy: x2.5 fire rate after the mods", () => {
    const off = fireRateOf('dual-toxocyst', [], 'off');
    expect(fireRateOf('dual-toxocyst', [], 'on') / off).toBeCloseTo(2.5, 9);
    const modded = fireRateOf('dual-toxocyst', ['gunslinger'], 'off');
    expect(fireRateOf('dual-toxocyst', ['gunslinger']) / modded).toBeCloseTo(2.5, 9);
  });

  it("Dual Toxocyst's Frenzy: +100% Toxin, which combines with Heated Charge's Heat", () => {
    expect(typesOf('dual-toxocyst', [], 'off')).not.toContain('toxin');
    expect(typesOf('dual-toxocyst', [], 'on')).toContain('toxin');
    expect(typesOf('dual-toxocyst', ['heated-charge'], 'on')).toContain('gas');
  });

  it("Pyrana Prime's second gun: x1.4 fire rate after the mods", () => {
    const modded = fireRateOf('pyrana-prime', ['gunslinger'], 'off');
    expect(fireRateOf('pyrana-prime', ['gunslinger']) / modded).toBeCloseTo(1.4, 9);
  });

  it("Afentis's Ballistarii Might: +20% fire rate and +50% reload, added to the mods", () => {
    const braton = fireRateOf('braton', []);
    expect(fireRateOf('braton', ['ballistarii-might']) / braton).toBeCloseTo(1.2, 9);
    expect(fireRateOf('braton', ['speed-trigger', 'ballistarii-might']) / braton).toBeCloseTo(
      1.8,
      9,
    );
    expect(
      fireRateOf('gram-prime', ['ballistarii-might']) / fireRateOf('gram-prime', []),
    ).toBeCloseTo(1.2, 9);
    const reload = (modules: readonly string[]) =>
      must(attackOf('braton', modules, 'on').stats.reloadTime, 'A reload').value;
    expect(reload([]) / reload(['ballistarii-might'])).toBeCloseTo(1.5, 9);
  });
});
