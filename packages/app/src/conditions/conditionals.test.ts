import { describe, expect, it } from 'vitest';

import type { Switched } from './conditionals';
import { stackNoun, startingStacks, triggerWords, withAll, withStacks } from './conditionals';

const hell: Switched = {
  source: { id: 'galvanized-hell', name: 'Galvanized Hell' },
  trigger: 'onKill',
  stacks: 0,
  maxStacks: 4,
};

describe('triggerWords', () => {
  it('says a trigger as the wireframes do', () => {
    expect(triggerWords('onKill')).toBe('on kill');
    expect(triggerWords('whileAiming')).toBe('while aiming');
    expect(triggerWords('onOwnShieldBreak')).toBe('when your shields break');
  });

  it('names a status by its type', () => {
    expect(triggerWords('onStatus:cold')).toBe('on Cold status');
  });
});

describe('startingStacks', () => {
  it('starts at the most when all are on, and at none when off', () => {
    expect(startingStacks(hell, withAll('on'), false)).toBe(4);
    expect(startingStacks(hell, withAll('off'), false)).toBe(0);
  });

  it('takes an override over all, at most the most', () => {
    const settings = withStacks(withAll('on'), hell, 2);
    expect(startingStacks(hell, settings, false)).toBe(2);
  });

  it('lets aiming alone set whileAiming', () => {
    const scope = { ...hell, trigger: 'whileAiming' as const, maxStacks: 1 };
    expect(startingStacks(scope, withAll('off'), true)).toBe(1);
    expect(startingStacks(scope, withAll('on'), false)).toBe(0);
  });
});

describe('withStacks', () => {
  it('writes no override where all says as much', () => {
    expect(withStacks(withAll('on'), hell, 4)).toEqual(withAll('on'));
    expect(withStacks(withAll('on'), hell, 0).overrides).toEqual([
      { sourceId: 'galvanized-hell', trigger: 'onKill', state: 'off' },
    ]);
  });

  it("replaces the conditional's own override, and drops it back to all", () => {
    const two = withStacks(withAll('off'), hell, 2);
    expect(two.overrides).toEqual([
      { sourceId: 'galvanized-hell', trigger: 'onKill', state: { stacks: 2 } },
    ]);
    expect(withStacks(two, hell, 0)).toEqual(withAll('off'));
  });
});

describe('a conditional whose stacks only a fight builds (Secondary Enervate, ABA-412)', () => {
  const enervate: Switched = {
    source: { id: 'secondary-enervate', name: 'Secondary Enervate' },
    trigger: 'onHit',
    stacks: 0,
    maxStacks: 200,
    startsEmpty: true,
  };

  it('starts at none when all are on', () => {
    expect(startingStacks(enervate, withAll('on'), false)).toBe(0);
  });

  it('starts as set by hand, at its most too', () => {
    expect(startingStacks(enervate, withStacks(withAll('on'), enervate, 200), false)).toBe(200);
    expect(startingStacks(enervate, withStacks(withAll('on'), enervate, 12), false)).toBe(12);
    expect(withStacks(withAll('on'), enervate, 0)).toEqual(withAll('on'));
  });
});

describe('stackNoun', () => {
  it('says what a stack counts for the triggers whose stacks the player counts', () => {
    expect(stackNoun('onAbilityCast')).toBe('casts');
    expect(stackNoun('whileBuffingAllies')).toBe('buffs on allies');
    expect(stackNoun('onWeaponSwap')).toBe('combo multipliers spent');
    expect(stackNoun('onKill')).toBeUndefined();
    expect(stackNoun('onStatus:cold')).toBeUndefined();
  });
});
