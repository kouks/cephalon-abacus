import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { simulate } from '#engine/api.ts';
import { buildMetrics } from '#engine/metrics/buildMetrics.ts';

import { realLibrary as library } from './realAttack.ts';

type Setup = {
  readonly weaponId?: string;
  readonly enemyId?: string;
  readonly modules?: readonly string[];
};

/** A rank 30 weapon, a Braton unless named, at a level 1 enemy, a Lancer unless named, every switch on. */
const metricsOf = ({ weaponId = 'braton', enemyId = 'lancer', modules = [] }: Setup) => {
  const build = {
    ...scenario.build,
    weaponId,
    modules: modules.map((moduleId) => ({ moduleId })),
    conditionals: { all: 'on', overrides: [] },
  };
  const enemy = { ...scenario.enemy, id: enemyId, level: 1 };
  return buildMetrics(scenarioSchema.parse({ ...scenario, build, enemy }), library);
};

const attackOf = (setup: Setup) => must(metricsOf(setup).byAttack[0], 'An attack');
const hitOf = (setup: Setup) => must(attackOf(setup).shots[0]?.shot.hits[0], 'A hit').hit;
const procsOf = (setup: Setup) =>
  hitOf(setup).trace.procs.reduce((sum, { count }) => sum + count, 0);

/** The combo multiplier at each of a Heat Dagger's first 30 hits on a level 100 Heavy Gunner. */
const comboOf = (modules: readonly string[]) => {
  const build = {
    ...scenario.build,
    weaponId: 'heat-dagger',
    modules: modules.map((moduleId) => ({ moduleId })),
  };
  const enemy = { id: 'heavy-gunner', level: 100, steelPath: false, modifiers: [] };
  const fight = { ...scenario, build, enemy, aim: { head: 0, body: 1 }, duration: 40 };
  return simulate(scenarioSchema.parse(fight), library)
    .trace.slice(0, 30)
    .map(({ combo }) => combo);
};

describe('Madurai (its page, ABA-274)', () => {
  it('Void Strike at full energy: +1000%, beside Serration in the base', () => {
    const serration = metricsOf({ modules: ['serration'] }).perShot;
    const both = metricsOf({ modules: ['serration', 'void-strike'] }).perShot;
    expect(both / serration).toBeCloseTo((1 + 1.65 + 10) / (1 + 1.65), 2);
  });

  it('Void Fuel: +40% ammo efficiency', () => {
    expect(attackOf({ modules: ['void-fuel'] }).stats.ammoEfficiency.value).toBeCloseTo(0.4, 12);
  });
});

describe('Naramon (its page, ABA-274)', () => {
  it('Killer’s Rush: +50% melee crit chance, added to the mods', () => {
    const chanceOf = (modules: readonly string[]) =>
      attackOf({ weaponId: 'gram', modules }).stats.critChance.value;
    const withMod = chanceOf(['true-steel']);
    const both = chanceOf(['true-steel', 'killers-rush']);
    const base = chanceOf([]);
    expect(both).toBeCloseTo(base * (1 + 1.2 + 0.5), 12);
    expect(withMod).toBeCloseTo(base * 2.2, 12);
  });

  it('Opening Slam: a hit’s combo count doubles, so 2x comes at the 11th hit, not the 21st', () => {
    const plain = comboOf([]);
    const slammed = comboOf(['opening-slam']);
    expect(plain.indexOf(2)).toBe(20);
    expect(slammed.indexOf(2)).toBe(10);
    expect(slammed.indexOf(3)).toBe(20);
  });

  it('Vexoric Tauron Strike: +8 combo an enemy it hits, 30 of them 240, a Heat Dagger at 12x', () => {
    expect(hitOf({ weaponId: 'heat-dagger', modules: ['vexoric-tauron-strike'] }).trace.combo).toBe(
      12,
    );
  });
});

describe('Unairu and Vazarin, on the enemy (their pages, ABA-274)', () => {
  it('Magnetic Flare: a Crewman’s shields gone', () => {
    const shieldOf = (modules: readonly string[]) =>
      must(metricsOf({ enemyId: 'crewman', modules }).enemy, 'Its stats').shield.value;
    expect(shieldOf([])).toBeGreaterThan(0);
    expect(shieldOf(['magnetic-flare'])).toBe(0);
  });

  it('Eroding Rapids: +100% status vulnerability, as Tau’s, so twice the procs', () => {
    expect(procsOf({ modules: ['eroding-rapids'] })).toBeCloseTo(2 * procsOf({}), 12);
  });
});
