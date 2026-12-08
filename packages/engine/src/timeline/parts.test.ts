import { describe, expect, it } from 'vitest';

import { partsAfter } from './parts';
import { stateOf } from './enemyState';

const left = { overguard: 0, shield: 0, health: 1000 };

const onPart = (id: string, amount: number, shown: number) => ({
  part: { id },
  amount,
  dealt: [{ chance: 1, dealt: [{ layer: 'health' as const, shown, applied: shown }] }],
});

describe('a fight’s parts with health of their own (BIBLE §11)', () => {
  it('lose what health shows for hits on them, as much of each hit as there is', () => {
    const state = { ...stateOf(left), parts: new Map([['backpack', 200]]) };
    const after = partsAfter(state, [onPart('backpack', 0.5, 183), onPart('body', 1, 61)]);
    expect([...(after.parts ?? [])]).toEqual([['backpack', 200 - 91.5]]);
  });

  it('keep none below nothing', () => {
    const state = { ...stateOf(left), parts: new Map([['backpack', 17]]) };
    expect(partsAfter(state, [onPart('backpack', 1, 183)]).parts?.get('backpack')).toBe(0);
  });

  it('are none on an enemy without them', () => {
    expect(partsAfter(stateOf(left), [onPart('backpack', 1, 183)]).parts).toBeUndefined();
  });
});
