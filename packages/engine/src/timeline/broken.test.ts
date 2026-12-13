import { describe, expect, it } from 'vitest';

import { leftAfter } from './broken';

const FULL = { overguard: 0, shield: 100, health: 1000 };
const HIT = { overguard: 0, shield: 0, health: 900 };

describe('leftAfter', () => {
  it('takes what each outcome takes, as much of it as there is', () => {
    expect(leftAfter(FULL, [[0.5, HIT]])).toEqual({ overguard: 0, shield: 50, health: 950 });
    expect(leftAfter(FULL, [])).toEqual(FULL);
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
