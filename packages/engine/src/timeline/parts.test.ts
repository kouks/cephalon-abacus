import { describe, expect, it } from 'vitest';

import type { Target } from '@/resolve/target';

import { partsAfter, selfDestructOf } from './parts';
import { stateOf } from './enemyState';

const left = { overguard: 0, shield: 0, health: 1000 };

const onPart = (id: string, amount: number, shown: number) => ({
  part: { id },
  amount,
  dealt: [{ chance: 1, dealt: [{ layer: 'health' as const, shown, applied: shown }] }],
});

describe('a fight’s parts with health of their own (BIBLE §11)', () => {
  it('lose what health shows for hits on them, as much of each hit as there is', () => {
    const state = { ...stateOf(left), parts: new Map([['backpack', [200]]]) };
    const after = partsAfter(state, [onPart('backpack', 0.5, 183), onPart('body', 1, 61)]);
    expect([...(after.parts ?? [])]).toEqual([['backpack', [200 - 91.5]]]);
  });

  it('keep none below nothing', () => {
    const state = { ...stateOf(left), parts: new Map([['backpack', [17]]]) };
    expect(partsAfter(state, [onPart('backpack', 1, 183)]).parts?.get('backpack')).toEqual([0]);
  });

  it('are none on an enemy without them', () => {
    expect(partsAfter(stateOf(left), [onPart('backpack', 1, 183)]).parts).toBeUndefined();
  });

  it('break one copy after another, a hit taking no more than the copy it lands on has', () => {
    const state = { ...stateOf(left), parts: new Map([['canisters', [388, 388]]]) };
    const once = partsAfter(state, [onPart('canisters', 1, 500)]);
    expect(once.parts?.get('canisters')).toEqual([0, 388]);
    expect(partsAfter(once, [onPart('canisters', 1, 100)]).parts?.get('canisters')).toEqual([
      0, 288,
    ]);
  });
});

describe('a part that destroys the enemy once its copies break (BIBLE §11, ABA-144)', () => {
  const target: Target = {
    id: 'rogue-culverin',
    name: 'Rogue Culverin',
    parts: new Map([
      ['canisters', { id: 'canisters', multiplier: 1.5, bodyParts: [], selfDestruct: 3 }],
    ]),
  };
  const parts = (...copies: number[]) => new Map([['canisters', copies]]);

  it('kills it its seconds after the hit that breaks the last', () => {
    expect(selfDestructOf(parts(0, 5), parts(0, 0), { target, at: 2 })).toEqual([
      { kind: 'enemyDeath', at: 5 },
    ]);
  });

  it('does nothing while a copy is left, or once it has already gone off', () => {
    expect(selfDestructOf(parts(5, 5), parts(0, 5), { target, at: 2 })).toEqual([]);
    expect(selfDestructOf(parts(0, 0), parts(0, 0), { target, at: 2 })).toEqual([]);
  });
});
