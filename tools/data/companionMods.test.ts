import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { evaluate } from '#engine/api.ts';
import { buildMetrics } from '#engine/metrics/buildMetrics.ts';

import { realLibrary as library } from './realAttack.ts';

type Setup = {
  readonly weaponId?: string;
  readonly modules?: readonly string[];
  /** Vicious Bond's stacks, its companion's hits. Absent: at its most. */
  readonly hits?: number;
  readonly level?: number;
};

const parse = ({ weaponId = 'braton', modules = [], hits, level = 1 }: Setup) => {
  const overrides =
    hits === undefined
      ? []
      : [{ sourceId: 'vicious-bond', trigger: 'onCompanionHit', state: { stacks: hits } }];
  return scenarioSchema.parse({
    ...scenario,
    build: {
      ...scenario.build,
      weaponId,
      modules: modules.map((moduleId) => ({ moduleId })),
      conditionals: { all: 'on', overrides },
    },
    enemy: { id: 'lancer', level, steelPath: false, modifiers: [] },
    aim: { head: 0, body: 1 },
  });
};

/** A rank 30 weapon's first attack, a Braton unless named, at the body of a Lancer. */
const attackOf = (setup: Setup) =>
  must(buildMetrics(parse(setup), library).byAttack[0], 'An attack');

const statsOf = (weaponId: string, modules: readonly string[] = []) =>
  attackOf({ weaponId, modules }).stats;

const armorOf = (setup: Setup) =>
  must(must(evaluate(parse({ level: 60, ...setup }), library).trace[0], 'A hit').armor, 'Armor');

describe('the companion mods that reach the Warframe’s weapons (ABA-346)', () => {
  it('Reinforced Bond: +60% fire rate, added to the mods, not doubled on a bow', () => {
    const fireRate = (weaponId: string, modules: readonly string[] = []) =>
      statsOf(weaponId, modules).fireRate.value;
    expect(fireRate('braton', ['reinforced-bond']) / fireRate('braton')).toBeCloseTo(1.6, 9);
    const both = fireRate('braton', ['speed-trigger', 'reinforced-bond']);
    expect(both / fireRate('braton')).toBeCloseTo(1 + 0.6 + 0.6, 9);
    expect(fireRate('cernos', ['reinforced-bond']) / fireRate('cernos')).toBeCloseTo(1.6, 9);
  });

  it('Tenacious Bond: +1.2x crit multiplier, added after the mods', () => {
    const multiplier = (modules: readonly string[]) =>
      statsOf('braton', modules).critMultiplier.value;
    expect(multiplier(['tenacious-bond'])).toBeCloseTo(multiplier([]) + 1.2, 9);
    const modded = multiplier(['vital-sense']);
    expect(multiplier(['vital-sense', 'tenacious-bond'])).toBeCloseTo(modded + 1.2, 9);
  });

  it("Cat's Eye: +60% crit chance, flat after the mods", () => {
    const chance = (modules: readonly string[]) => statsOf('braton', modules).critChance.value;
    expect(chance(['cats-eye'])).toBeCloseTo(0.12 + 0.6, 9);
    expect(chance(['point-strike', 'cats-eye'])).toBeCloseTo(0.12 * 2.5 + 0.6, 9);
  });

  it('Anabolic Pollination: +100% Toxin, which never combines with Hellfire’s Heat', () => {
    const types = (modules: readonly string[]) => [
      ...attackOf({ modules }).composition.types.keys(),
    ];
    expect(types(['anabolic-pollination'])).toContain('toxin');
    const both = types(['hellfire', 'anabolic-pollination']);
    expect(both).toEqual(expect.arrayContaining(['heat', 'toxin']));
    expect(both).not.toContain('gas');
  });

  it('Detect Vulnerability: x2.75 on its spot, a final multiplier of its own', () => {
    const perShot = (modules: readonly string[]) => attackOf({ modules }).perShot;
    expect(perShot(['detect-vulnerability']) / perShot([])).toBeCloseTo(2.75, 9);
  });

  it('Vicious Bond: 15% of the armor a companion hit, all of it at its most (7 hits)', () => {
    const armor = armorOf({});
    expect(armorOf({ modules: ['vicious-bond'], hits: 2 })).toBe(Math.floor(armor * 0.7));
    expect(armorOf({ modules: ['vicious-bond', 'corrosive-projection'], hits: 2 })).toBe(
      Math.floor(armor * (1 - 0.3 - 0.18)),
    );
    expect(armorOf({ modules: ['vicious-bond'] })).toBe(0);
  });

  it('Sharpened Claws: 120% of the armor, so all of it', () => {
    expect(armorOf({})).toBeGreaterThan(0);
    expect(armorOf({ modules: ['sharpened-claws'] })).toBe(0);
  });
});
