import { describe, expect, it } from 'vitest';

import { hitMultiplier, sniperMultiplier } from './sniperCombo';

describe('the sniper combo multiplier (BIBLE §4)', () => {
  it.each([
    [0, 1],
    [4, 1],
    [5, 1.5],
    [14, 1.5],
    [15, 2],
    [44, 2],
    [45, 2.5],
    [135, 3],
    [405, 3.5],
    [1215, 4],
  ])('is %d hits at Vectis Prime’s 5: %dx', (hits, multiplier) => {
    expect(sniperMultiplier(hits, 5)).toBe(multiplier);
  });

  it('starts at 1.5x on its first hit where it needs one (Vectis), and 2x at 3', () => {
    expect([1, 2, 3, 9].map((hits) => sniperMultiplier(hits, 1))).toEqual([1.5, 1.5, 2, 2.5]);
  });

  it('weighs a fractional multishot’s draws: 1.9 at 3 is 1 pellet at 1x or 2 at 1.5x (T-81)', () => {
    const at3 = { count: 3, minHits: 5, reset: 2 };
    expect(hitMultiplier(at3, 2)).toBe(1.5);
    expect(hitMultiplier(at3, 1.9)).toBeCloseTo((0.1 * 1 * 1 + 0.9 * 2 * 1.5) / 1.9, 12);
  });
});
