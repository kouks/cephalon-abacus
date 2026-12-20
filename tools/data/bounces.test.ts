import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { simulate } from '#engine/api.ts';

import { realLibrary as library } from './realAttack.ts';

/** How many of ten enemies, too far apart for its explosions, one throw of the Glaive hits. */
const hitBy = (modules: readonly { readonly moduleId: string; readonly rank?: number }[]) => {
  const placed = Array.from({ length: 10 }, (_, n) => ({ id: 'heavy-gunner', x: 10 * n, y: 5 }));
  const { timeline } = simulate(
    scenarioSchema.parse({
      ...scenario,
      build: { ...scenario.build, weaponId: 'glaive', attackId: 'throw', modules },
      enemy: { id: 'heavy-gunner', level: 100, steelPath: true, modifiers: [] },
      distance: 5,
      duration: 0.1,
      group: { placed, targeting: { rule: 'value' } },
    }),
    library,
  );
  const enemies = timeline.group?.enemies ?? [];
  return enemies.filter(({ taken }) => taken.asTarget + taken.splash > 0).length;
};

describe('the mods that change a glaive’s 3 bounces (their pages, ABA-641)', () => {
  it.each([
    [[], 3],
    [[{ moduleId: 'rebound' }], 7],
    [[{ moduleId: 'rebound', rank: 0 }], 4],
    [[{ moduleId: 'quick-return' }], 1],
  ])('%o: a throw hits %d', (modules, enemies) => {
    expect(hitBy(modules)).toBe(enemies);
  });
});

it.each([
  ['fomorian-accelerant', ['drakgoon', 'kuva-drakgoon'], 'projectileSpeed'],
  ['kinetic-ricochet', ['tetra', 'prisma-tetra', 'tenet-tetra'], 'range'],
])('%s fits %j and changes its %s alone: its bounces need walls (ABA-641)', (id, fits, bucket) => {
  const mod = must(library.modules.get(id), id);
  const families = new Set(fits.map((weapon) => library.weapons.get(weapon)?.family));
  expect([...families]).toEqual(mod.compat.families);
  expect(mod.effects.map((effect) => effect.bucket)).toEqual([bucket]);
});
