import { expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { evaluate } from '#engine/api.ts';

import { loadRealLibrary } from './loadRealLibrary.ts';

const library = loadRealLibrary();

/** The library with no cap on the Zealoid Prelate. */
const uncapped = {
  ...library,
  enemies: new Map(
    [...library.enemies].map(([id, enemy]) => {
      const { attenuation, ...rest } = enemy;
      return [id, attenuation === undefined ? enemy : rest] as const;
    }),
  ),
};

/** The first hit of a weapon's shot at the Zealoid Prelate's body. */
const hitOn = (weaponId: string, from = library) => {
  const build = { ...scenario.build, weaponId, modules: [] };
  const enemy = { id: 'zealoid-prelate', level: 100, steelPath: false, modifiers: [] };
  const aim = { head: 0, body: 1 };
  const result = evaluate(scenarioSchema.parse({ ...scenario, build, enemy, aim }), from);
  const { hit } = must(result.byAttack[0]?.shots[0]?.shot.hits[0], 'A hit');
  const factor = hit.trace.factors.find(({ name }) => name === 'attenuation');
  const white = must(hit.tiers[0], 'A white tier').total;
  return { factor: factor?.value, white, warnings: result.warnings };
};

/** Reinhard's curve with a cap of 1,000,000: D × M ÷ (D × pellets + M). */
const capped = (damage: number, pellets: number) =>
  (damage * 1_000_000) / (damage * pellets + 1_000_000);

it('caps what a trigger pull deals to the Zealoid Prelate at 1,000,000 (its wiki page)', () => {
  const { factor, white, warnings } = hitOn('vectis-prime');
  const before = hitOn('vectis-prime', uncapped);
  expect(before.factor).toBeUndefined();
  expect(factor).toBeLessThan(1);
  expect(white).toBeCloseTo(capped(before.white, 1), 6);
  expect(warnings).toContainEqual({
    code: 'enemyLeftOut',
    enemyId: 'zealoid-prelate',
    what: 'attenuation',
  });
});

it('counts the Kohm’s 12 pellets at its shotgun share, 0.8', () => {
  expect(hitOn('kohm').white).toBeCloseTo(capped(hitOn('kohm', uncapped).white, 12 * 0.8), 6);
});
