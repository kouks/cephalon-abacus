import { describe, expect, it } from 'vitest';

import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { evaluate } from '#engine/api.ts';

import { loadRealLibrary } from './loadRealLibrary.ts';

const library = loadRealLibrary();

/** Each strike of a Glaive Prime throw on a Runner with one status type, by attack. */
const throwOn = (modules: readonly string[]) => {
  const build = {
    ...scenario.build,
    weaponId: 'glaive-prime',
    attackId: 'throw',
    modules: modules.map((moduleId) => ({ moduleId })),
  };
  const enemy = {
    id: 'runner',
    level: 1,
    steelPath: false,
    modifiers: [],
    statuses: { lifted: 1 },
  };
  const met = scenarioSchema.parse({ ...scenario, build, enemy, aim: { head: 0, body: 1 } });
  const { byAttack } = evaluate(met, library);
  const shots = byAttack.find(({ attackId }) => attackId === 'throw')?.shots ?? [];
  return new Map(shots.map(({ attackId, shot }) => [attackId, shot.total]));
};

describe('Condition Overload on Glaive Prime (the wiki’s Condition Overload page)', () => {
  const plain = throwOn([]);
  const overloaded = throwOn(['condition-overload']);
  const gain = (attackId: string) =>
    (overloaded.get(attackId) ?? 0) / (plain.get(attackId) ?? Number.NaN);

  it('reaches the thrown glaive (Hotfix 28.0.6), counting Lifted', () => {
    expect(gain('throw')).toBeCloseTo(1.7998, 9);
  });

  it('leaves out its recall explosion, a radial attack', () => {
    expect(gain('throw-recall-explosion')).toBeCloseTo(1, 9);
  });
});
