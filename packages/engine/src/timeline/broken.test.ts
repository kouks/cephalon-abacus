import { describe, expect, it } from 'vitest';

import { leftAfter } from './broken';

const FULL = { overguard: 0, shield: 100, health: 1000 };
const HIT = { overguard: 0, shield: 0, health: 900 };

describe('leftAfter', () => {
  it('takes what each outcome takes, as much of it as there is', () => {
    expect(leftAfter(FULL, [[0.5, HIT]])).toEqual({ overguard: 0, shield: 50, health: 950 });
    expect(leftAfter(FULL, [])).toEqual(FULL);
  });

  /** 0.7 + 0.2 + 0.1 is just under 1, and a layer left with 1e-14 of it was never broken. */
  it('leaves none of a layer that every outcome breaks, whatever their shares round to', () => {
    const outcomes = [0.7, 0.2, 0.1].map((share) => [share, HIT] as const);
    expect(outcomes.reduce((sum, [share]) => sum + share, 0)).toBeLessThan(1);
    expect(leftAfter(FULL, outcomes).shield).toBe(0);
  });

  /** It used to mix shares as chances, so a share of 2 left twice what one tick does. */
  it('takes a share past 1 as several at once, and never heals (ABA-355)', () => {
    expect(leftAfter(FULL, [[2, HIT]])).toEqual({ overguard: 0, shield: 0, health: 800 });
    expect(leftAfter(FULL, [[3, { ...HIT, health: 600 }]]).health).toBe(0);
  });

  it('keeps endless health endless, hit whole or more', () => {
    const endless = { ...HIT, health: Infinity };
    expect(leftAfter({ ...FULL, health: Infinity }, [[1, endless]]).health).toBe(Infinity);
    expect(leftAfter({ ...FULL, health: Infinity }, [[2, endless]]).health).toBe(Infinity);
  });
});
