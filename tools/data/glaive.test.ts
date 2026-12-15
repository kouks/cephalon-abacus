import { describe, expect, it } from 'vitest';

import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { evaluate } from '#engine/api.ts';

import { loadRealLibrary } from './loadRealLibrary.ts';

const library = loadRealLibrary();

type Module = { readonly moduleId: string; readonly rank?: number };

/** Each strike of a throw on a Runner with one status type, by attack: Glaive Prime's, or another's. */
const throwOn = (modules: readonly Module[], weaponId = 'glaive-prime') => {
  const build = { ...scenario.build, weaponId, attackId: 'throw', modules };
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
  const overloaded = throwOn([{ moduleId: 'condition-overload' }]);
  const gain = (attackId: string) =>
    (overloaded.get(attackId) ?? 0) / (plain.get(attackId) ?? Number.NaN);

  it('reaches the thrown glaive (Hotfix 28.0.6), counting Lifted', () => {
    expect(gain('throw')).toBeCloseTo(1.7998, 9);
  });

  it('leaves out its recall explosion, a radial attack', () => {
    expect(gain('throw-recall-explosion')).toBeCloseTo(1, 9);
  });
});

describe('a throw’s bounce explosion (Volatile Rebound’s page, ABA-442)', () => {
  const bounce = (modules: readonly Module[], weaponId?: string) =>
    throwOn(modules, weaponId).get('throw-bounce-explosion') ?? Number.NaN;
  const rebound = (rank: number) => [{ moduleId: 'volatile-rebound', rank }];

  it('goes off with Volatile Rebound alone, a quarter as often at rank 0 as at rank 3', () => {
    expect(bounce([])).toBe(0);
    expect(bounce(rebound(3))).toBeGreaterThan(0);
    expect(bounce(rebound(0)) / bounce(rebound(3))).toBeCloseTo(0.25, 9);
  });

  it('takes no Condition Overload, a radial attack, and leaves the throw as it was', () => {
    const overloaded = [...rebound(3), { moduleId: 'condition-overload' }];
    expect(bounce(overloaded) / bounce(rebound(3))).toBeCloseTo(1, 9);
    expect(throwOn(rebound(3)).get('throw')).toBe(throwOn([]).get('throw'));
  });

  it('goes off on every Wolf Sledge throw, with no mod (its page)', () => {
    expect(bounce([], 'wolf-sledge')).toBeGreaterThan(0);
  });
});
