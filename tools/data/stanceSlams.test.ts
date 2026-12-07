import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { evaluate } from '#engine/api.ts';

import { loadRealLibrary } from './loadRealLibrary.ts';

const library = loadRealLibrary();

/** Gram Prime, unmodded, on a level 200 Charger Eximus's Overguard, as T-16 read it. */
const gramOn = (build: object) =>
  evaluate(
    scenarioSchema.parse({
      ...scenario,
      build: { ...scenario.build, weaponId: 'gram-prime', modules: [], ...build },
      enemy: { id: 'charger-eximus', level: 200, steelPath: false, modifiers: [] },
      distance: 1,
    }),
    library,
  );

const slamOf = (id: string) => {
  const hit = gramOn({ stance: { id, combo: 'neutral' } }).stance?.swings[2]?.hits[1];
  return must(hit, 'The third swing has a slam').attack;
};

describe('a stance’s slam hits (T-16, ABA-120)', () => {
  it.each(['cleaving-whirlwind', 'stanceless-heavy-blade'])(
    '%s: the third swing’s slam is Gram Prime’s slam attack',
    (id) => {
      const own = gramOn({ attackId: 'slam' }).byAttack.find(({ attackId }) => attackId === 'slam');
      const { attackId, perShot } = slamOf(id);
      expect(attackId).toBe('slam');
      expect(perShot).toBeCloseTo(must(own, 'Gram Prime slams').perShot, 9);
    },
  );
});
