import { describe, expect, it } from 'vitest';

import { seededDraws, seedsFrom, xoshiro128 } from './seeded';

const take = (next: () => number, count: number) => Array.from({ length: count }, next);

describe('the seeded source of draws (BIBLE §9)', () => {
  it('is xoshiro128**: its authors’ first numbers from the state 1, 2, 3, 4', () => {
    expect(take(xoshiro128([1, 2, 3, 4]), 6)).toEqual([
      11520, 0, 5927040, 70819200, 2031721883, 1637235492,
    ]);
  });

  it('draws the same numbers from the same seed, and others from another', () => {
    expect(take(seededDraws(7), 5)).toEqual(take(seededDraws(7), 5));
    expect(take(seededDraws(7), 5)).not.toEqual(take(seededDraws(8), 5));
  });

  it('draws in [0, 1), half of them below a half', () => {
    const draws = take(seededDraws(1), 20_000);
    expect(draws.every((draw) => draw >= 0 && draw < 1)).toBe(true);
    const mean = draws.reduce((sum, draw) => sum + draw, 0) / draws.length;
    expect(mean).toBeCloseTo(0.5, 2);
  });

  it('gives each run of a fight a seed of its own, the same each time', () => {
    const seeds = seedsFrom(1, 1000);
    expect(new Set(seeds).size).toBe(1000);
    expect(seedsFrom(1, 3)).toEqual(seeds.slice(0, 3));
  });
});
