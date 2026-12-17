import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { buildMetrics } from '#engine/metrics/buildMetrics.ts';

import { realLibrary as library } from './realAttack.ts';

/** A weapon's first attack at the body of a level 1 Lancer, every switch on, at its most stacks. */
const attackOf = (weaponId: string, modules: readonly string[] = []) => {
  const equipped = modules.map((moduleId) => ({ moduleId }));
  const conditionals = { all: 'on', overrides: [] };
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

const factorOf = (name: string, weaponId: string, modules: readonly string[] = []) => {
  const hit = must(attackOf(weaponId, modules).shots[0]?.shot.hits[0], 'A hit').hit;
  return hit.trace.factors.find((factor) => factor.name === name)?.value ?? 0;
};

const baseOf = (weaponId: string, modules: readonly string[] = []) =>
  factorOf('base', weaponId, modules);

const statsOf = (weaponId: string, modules: readonly string[] = []) =>
  attackOf(weaponId, modules).stats;

describe('the Warframe arcanes that buff weapons (ABA-344)', () => {
  it('Arcane Blade Charger: +300% on melee, added to Pressure Point, and nothing on a Braton', () => {
    const both = baseOf('gram-prime', ['pressure-point', 'arcane-blade-charger']);
    expect(both / baseOf('gram-prime')).toBeCloseTo(1 + 1.2 + 3, 9);
    expect(baseOf('braton', ['arcane-blade-charger'])).toBeCloseTo(baseOf('braton'), 12);
  });

  it('Arcane Strike: +60% attack speed on melee, and nothing on a Braton', () => {
    const faster = statsOf('gram-prime', ['arcane-strike']).fireRate.value;
    expect(faster / statsOf('gram-prime').fireRate.value).toBeCloseTo(1.6, 9);
    const braton = statsOf('braton', ['arcane-strike']).fireRate.value;
    expect(braton).toBeCloseTo(statsOf('braton').fireRate.value, 12);
  });

  it('Arcane Momentum: +150% reload speed on a sniper rifle, and nothing on a Braton', () => {
    const reload = (weaponId: string, modules: readonly string[] = []) =>
      must(statsOf(weaponId, modules).reloadTime, 'A reload').value;
    expect(reload('vectis', ['arcane-momentum'])).toBeCloseTo(reload('vectis') / 2.5, 9);
    expect(reload('braton', ['arcane-momentum'])).toBeCloseTo(reload('braton'), 12);
  });

  it('Arcane Hot Shot: 50 stacks of +6% crit chance, added to Point Strike', () => {
    expect(statsOf('braton', ['arcane-hot-shot']).critChance.value).toBeCloseTo(0.12 * 4, 9);
    const both = statsOf('braton', ['point-strike', 'arcane-hot-shot']).critChance.value;
    expect(both).toBeCloseTo(0.12 * (1 + 1.5 + 3), 9);
  });

  it('Arcane Crepuscular: +3x crit multiplier, added after the mods', () => {
    const multiplier = (modules: readonly string[]) =>
      statsOf('braton', modules).critMultiplier.value;
    expect(multiplier(['arcane-crepuscular'])).toBeCloseTo(multiplier([]) + 3, 9);
    const modded = multiplier(['vital-sense']);
    expect(modded / multiplier([])).toBeCloseTo(2.2, 9);
    expect(multiplier(['vital-sense', 'arcane-crepuscular'])).toBeCloseTo(modded + 3, 9);
  });

  it('Arcane Truculence: 10 Viral stacks on the enemy all fight, so ×4.25 on its health (ABA-518)', () => {
    expect(factorOf('amplifier', 'braton')).toBeCloseTo(1, 12);
    expect(factorOf('amplifier', 'braton', ['arcane-truculence'])).toBeCloseTo(1 + 1 + 9 * 0.25, 9);
  });
});
