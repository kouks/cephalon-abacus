import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { evaluate } from '#engine/api.ts';
import { buildMetrics } from '#engine/metrics/buildMetrics.ts';

import { realLibrary as library } from './realAttack.ts';

const parse = (weaponId: string, modules: readonly string[]) =>
  scenarioSchema.parse({
    ...scenario,
    build: { ...scenario.build, weaponId, modules: modules.map((moduleId) => ({ moduleId })) },
    enemy: { id: 'lancer', level: 1, steelPath: false, modifiers: [] },
  });

/** The base factor of a rank 30 weapon's first hit, with the named modules at max rank. */
const baseOf = (weaponId: string, modules: readonly string[] = []) => {
  const hit = must(evaluate(parse(weaponId, modules), library).trace[0], 'A hit');
  return must(
    hit.factors.find(({ name }) => name === 'base'),
    'Its base factor',
  ).value;
};

/** What the modules multiply a weapon's base damage by. */
const raised = (weaponId: string, modules: readonly string[], beside: readonly string[] = []) =>
  baseOf(weaponId, [...beside, ...modules]) / baseOf(weaponId, beside);

describe('the auras that reach a weapon (ABA-239)', () => {
  it('Rifle Amp raises a rifle’s and a bow’s damage, but not a pistol’s or a shotgun’s', () => {
    expect(raised('braton', ['rifle-amp'])).toBeCloseTo(1.27, 9);
    expect(raised('paris', ['rifle-amp'])).toBeCloseTo(1.27, 9);
    expect(raised('lex', ['rifle-amp'])).toBe(1);
    expect(raised('hek', ['rifle-amp'])).toBe(1);
  });

  it('adds to Serration, as its page’s Base Damage × (1 + Serration + Rifle Amp)', () => {
    expect(raised('braton', ['rifle-amp'], ['serration'])).toBeCloseTo(2.92 / 2.65, 9);
  });

  it.each([
    { aura: 'pistol-amp', weapon: 'lex', by: 1.27, other: 'braton' },
    { aura: 'shotgun-amp', weapon: 'hek', by: 1.18, other: 'braton' },
    { aura: 'steel-charge', weapon: 'skana', by: 1.6, other: 'braton' },
    { aura: 'dead-eye', weapon: 'vectis', by: 1.525, other: 'paris' },
  ])('$aura raises the $weapon’s damage by $by, and not the $other’s', (each) => {
    expect(raised(each.weapon, [each.aura])).toBeCloseTo(each.by, 9);
    expect(raised(each.other, [each.aura])).toBe(1);
  });

  it('Empowered Blades raises a heavy attack’s status chance, not a heavy slam’s', () => {
    const chanceOf = (attackId: string, modules: readonly string[]) => {
      const { byAttack } = buildMetrics(parse('skana', modules), library);
      const attack = must(
        byAttack.find((each) => each.attackId === attackId),
        attackId,
      );
      return attack.stats.statusChance.value;
    };
    expect(chanceOf('heavy', ['empowered-blades']) / chanceOf('heavy', [])).toBeCloseTo(1.6, 9);
    expect(chanceOf('heavy-slam', ['empowered-blades'])).toBe(chanceOf('heavy-slam', []));
    expect(chanceOf('normal', ['empowered-blades'])).toBe(chanceOf('normal', []));
  });
});
