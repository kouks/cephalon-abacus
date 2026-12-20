import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { evaluate, simulate } from '#engine/api.ts';

import { realLibrary as library } from './realAttack.ts';

type Instance = { readonly moduleId: string; readonly rank?: number };

/** Twenty-five Heavy Gunners in single file, 1 m apart from 10 m away, and a weapon's build. */
const scenarioOf = (weaponId: string, modules: readonly Instance[], build: object = {}) =>
  scenarioSchema.parse({
    ...scenario,
    build: { ...scenario.build, weaponId, modules, ...build },
    enemy: { id: 'heavy-gunner', level: 100, steelPath: true, modifiers: [] },
    distance: 10,
    duration: 0.05,
    group: {
      placed: Array.from({ length: 25 }, (_, n) => ({ id: 'heavy-gunner', x: 0, y: 10 + n })),
      targeting: { rule: 'value' },
    },
  });

/** How many of them one shot hits. */
const hitBy = (weaponId: string, modules: readonly Instance[], build: object = {}) => {
  const { timeline } = simulate(scenarioOf(weaponId, modules, build), library);
  const enemies = must(timeline.group, 'A group fight').enemies;
  return enemies.filter(({ taken }) => taken.asTarget + taken.splash > 0).length;
};

describe('the buffs that give punch through (their pages, ABA-606)', () => {
  it('a Braton stops at its target without one', () => {
    expect(hitBy('braton', [])).toBe(1);
  });

  it.each([
    [1, 21],
    [0.25, 6],
  ])('Seek at %d× range sends it through 10 m of bodies, 0.5 m each: %d hit', (range, hit) => {
    expect(hitBy('braton', [{ moduleId: 'seek' }], { abilityRange: range })).toBe(hit);
  });

  it('Qorvex’s passive, 3 m, takes it through six', () => {
    expect(hitBy('braton', [{ moduleId: 'qorvex-core-exposure' }])).toBe(7);
  });

  it('Garuda’s 1 m fits the Nagantaka and its Prime alone', () => {
    const buff = must(library.modules.get('garuda-nagantaka'), 'garuda-nagantaka');
    expect(buff.compat.families).toEqual([library.weapons.get('nagantaka-prime')?.family]);
    expect(hitBy('nagantaka', [{ moduleId: 'garuda-nagantaka' }])).toBe(3);
  });

  it('names Seek in the punch through, and adds 75% × strength to weak point damage', () => {
    const result = evaluate(
      scenarioOf('braton', [{ moduleId: 'seek' }], { abilityStrength: 2, abilityRange: 1.5 }),
      library,
    );
    const stats = must(result.byAttack[0], 'An attack').stats;
    const [total] = stats.punchThrough.totals;
    expect(stats.punchThrough.value).toBe(15);
    expect(total?.contributions.map(({ source }) => source.name)).toEqual(['Seek']);
    const seek = must(library.modules.get('seek'), 'seek').effects[0];
    expect(seek?.bucket).toBe('weakPoint.damage');
    expect(seek?.value).toEqual({ value: 0.75, times: ['abilityStrength'] });
  });
});
