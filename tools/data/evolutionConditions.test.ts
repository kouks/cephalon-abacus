import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { evaluate } from '#engine/api.ts';

import { realLibrary as library } from './realAttack.ts';

type Setup = {
  readonly weaponId: string;
  readonly evolution: string;
  /** The evolution's switch set on by hand. Absent: as every switch starts, which is on. */
  readonly on?: string;
  readonly all?: 'on' | 'off';
  readonly player?: object;
};

/** The weapon's normal attack on a level 1 neutral dummy's body, with one evolution. */
const normalOf = ({ weaponId, evolution, on, player, all = 'on' }: Setup) => {
  const overrides = on === undefined ? [] : [{ sourceId: evolution, trigger: on, state: 'on' }];
  const build = {
    ...scenario.build,
    weaponId,
    modules: [],
    evolutions: [evolution],
    conditionals: { all, overrides },
    ...(player === undefined ? {} : { player }),
  };
  const enemy = { id: 'neutral-dummy', level: 1, steelPath: false, modifiers: [] };
  const result = evaluate(scenarioSchema.parse({ ...scenario, build, enemy }), library);
  return must(
    result.byAttack.find(({ attackId }) => attackId === 'normal'),
    'A normal attack',
  );
};

const baseOf = (attack: ReturnType<typeof normalOf>) =>
  must(attack.shots[0]?.shot.hits[0], 'A hit').hit.trace.factors.find(({ name }) => name === 'base')
    ?.value;

describe('an evolution’s conditional lines (BIBLE §14, ABA-484)', () => {
  const reverie = { weaponId: 'braton', evolution: 'braton-daring-reverie' };

  it.each(['on', 'off'] as const)(
    'are a switch that starts off with every other %s: Daring Reverie gives its +24 alone',
    (all) => {
      const off = normalOf({ ...reverie, all });
      expect(baseOf(off)).toBe(24 + 24);
      expect(off.stats.ammoEfficiency.value).toBe(0);
    },
  );

  it.each([
    ['on', 1.2],
    ['off', 0.6],
  ] as const)(
    'but a line in the form follows the form, every switch %s: Obex’s +%f',
    (all, added) => {
      const obex = (evolution: string) =>
        normalOf({ weaponId: 'obex', evolution, all }).stats.critMultiplier.value;
      const coefficient = obex('obex-critical-coefficient') - obex('obex-armored-finisher');
      expect(coefficient).toBeCloseTo(added, 2);
    },
  );

  it('give the rest once their switch is on: +30 base damage and +50% ammo efficiency', () => {
    const on = normalOf({ ...reverie, on: 'whileChanneling' });
    expect(baseOf(on)).toBe(24 + 24 + 30);
    expect(on.stats.ammoEfficiency.value).toBeCloseTo(0.5, 9);
  });

  it.each([
    [450, 1],
    [451, 1.8],
    [2000, 1.8],
  ])(
    'read the player’s armor: Fortress Salvo at %i armor multiplies multishot by %f',
    (armor, times) => {
      const salvo = (player?: object) =>
        normalOf({
          weaponId: 'cestra',
          evolution: 'cestra-fortress-salvo',
          ...(player ? { player } : {}),
        }).stats.multishot.value;
      expect(salvo({ armor }) / salvo()).toBeCloseTo(times, 9);
    },
  );
});
