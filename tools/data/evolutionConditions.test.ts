import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { evaluate } from '#engine/api.ts';

import { realLibrary as library } from './realAttack.ts';

type Setup = {
  readonly weaponId: string;
  readonly evolution: string;
  /** The evolution's switch set by hand. Absent: off, as every other. */
  readonly on?: string;
  readonly player?: object;
};

/** The weapon's normal attack on a level 1 neutral dummy's body, with one evolution. */
const normalOf = ({ weaponId, evolution, on, player }: Setup) => {
  const overrides = on === undefined ? [] : [{ sourceId: evolution, trigger: on, state: 'on' }];
  const build = {
    ...scenario.build,
    weaponId,
    modules: [],
    evolutions: [evolution],
    conditionals: { all: 'off', overrides },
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

  it('are a switch, off as the others are: Daring Reverie gives its +24 base damage alone', () => {
    const off = normalOf(reverie);
    expect(baseOf(off)).toBe(24 + 24);
    expect(off.stats.ammoEfficiency.value).toBe(0);
  });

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
