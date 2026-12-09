import { describe, expect, it } from 'vitest';

import { moduleOf, weaponOf } from '@/testing/library';

import { capacityOf, drainAt, drainIn, fitOf } from './drain';

const serration = moduleOf('serration');

describe("drain (the wiki's Mods and Polarity pages)", () => {
  it('is the base drain and one a rank: Serration is 14 at rank 10, and 7 in a Madurai slot', () => {
    expect(drainAt(serration, 10)).toBe(14);
    expect(drainIn(serration, 10, 'madurai')).toBe(7);
    expect(drainIn(serration, 10, undefined)).toBe(14);
  });

  it('halves rounded up in a match, and adds a quarter rounded to the nearest elsewhere', () => {
    expect(drainIn(serration, 9, 'madurai')).toBe(7);
    expect(drainIn(serration, 9, 'universal')).toBe(7);
    const mismatched = [1, 2, 5, 6, 9, 10, 13, 14, 16].map((drain) =>
      drainIn({ ...serration, drain }, 0, 'naramon'),
    );
    expect(mismatched).toEqual([1, 3, 6, 8, 11, 13, 16, 18, 20]);
  });

  it('meets a slot as matched, mismatched or neutral; a universal slot takes no Umbra mod', () => {
    expect(fitOf(serration, 'universal')).toBe('matched');
    expect(fitOf({ ...serration, polarity: 'umbra' }, 'universal')).toBe('mismatched');
    expect(fitOf(moduleOf('primary-merciless'), 'madurai')).toBe('neutral');
  });

  it('is nothing for a module with no drain, as an arcane', () => {
    expect(drainIn(moduleOf('primary-merciless'), 5, 'madurai')).toBe(0);
  });

  it('gives a weapon twice its max rank, with a Catalyst', () => {
    expect(capacityOf(weaponOf('soma-prime'))).toBe(60);
    expect(capacityOf({ ...weaponOf('soma-prime'), maxRank: 40 })).toBe(80);
  });
});
