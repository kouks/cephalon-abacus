import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { evaluate } from '#engine/api.ts';

import { loadRealLibrary } from './loadRealLibrary.ts';

const real = loadRealLibrary();

type Reading = {
  readonly weaponId: string;
  readonly attackId: string;
  readonly combo?: number;
  readonly modules: readonly string[];
  readonly tier: number;
};

/** The library with the attack inflicting two Bleeds and rolling none: what the hit gave. */
const twoBleeds = ({ weaponId, attackId }: Reading) => {
  const weapon = must(real.weapons.get(weaponId), weaponId);
  const attacks = weapon.attacks.map((attack) =>
    attack.id === attackId
      ? { ...attack, statusChance: 0, forcedProcs: [{ status: 'bleed', count: 2 }] }
      : attack,
  );
  return { ...real, weapons: new Map([...real.weapons, [weaponId, { ...weapon, attacks }]]) };
};

/** The number the two Bleeds' tick shows, on the body of a level 200 Runner, as the cases had it. */
const shown = (reading: Reading, hitProcsTickAsOne: boolean) => {
  const { weaponId, attackId, combo, modules, tier } = reading;
  const scenario = scenarioSchema.parse({
    build: {
      weaponId,
      attackId,
      modules: modules.map((moduleId) => ({ moduleId })),
      conditionals: { all: 'off', overrides: [] },
      elementOrder: [],
      ...(combo === undefined ? {} : { combo }),
    },
    enemy: { id: 'runner', level: 200, steelPath: false, modifiers: [] },
    aim: { head: 0, body: 1 },
    distance: 1,
    duration: 1,
    mode: 'expected',
  });
  const result = evaluate(scenario, twoBleeds(reading), { assumptions: { hitProcsTickAsOne } });
  const attack = must(
    result.byAttack.find((each) => each.attackId === attackId),
    attackId,
  );
  const { hit } = must(attack.shots[0]?.shot.hits[0], 'A hit');
  const dot = must(
    hit.trace.dots.find((each) => each.tier === tier),
    'A bleed',
  );
  return Math.round(dot.count * dot.damage);
};

const CASES = [
  {
    name: 'T-15: Nikana Prime’s heavy attack at 2x, yellow',
    reading: {
      weaponId: 'nikana-prime',
      attackId: 'heavy',
      combo: 21,
      modules: ['phoenix-talons'],
      tier: 1,
    },
    is: 3325,
    other: 3326,
  },
  {
    name: 'T-64: Glaive Prime’s charged throw, white',
    reading: { weaponId: 'glaive-prime', attackId: 'charged-throw', modules: [], tier: 0 },
    is: 252,
    other: 253,
  },
];

describe('two Bleeds of one hit, shown as one number (BIBLE §8, ABA-95)', () => {
  it.each(CASES)(
    '$name: $is with one +1 (T-77), $other with one each',
    ({ reading, is, other }) => {
      expect(shown(reading, true)).toBe(is);
      expect(shown(reading, false)).toBe(other);
    },
  );
});
