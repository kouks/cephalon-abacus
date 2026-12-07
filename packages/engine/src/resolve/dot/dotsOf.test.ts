import { describe, expect, it } from 'vitest';

import { hit } from '@/testing/hit';

/** A bleed's tick of a seed in binary32: (seed + 1) × 0.35. */
const bleed = (seed: number) => Math.fround((seed + 1) * Math.fround(0.35));

/** The DoTs of one hit of the test rifle's 40 of a type, with these procs, never a crit. */
const dotsOf = (attack: object, hitProcsTickAsOne: boolean) =>
  hit({
    attack: { damage: { slash: 40 }, critChance: 0, statusChance: 0, ...attack },
    assumptions: { hitProcsTickAsOne },
  }).trace.dots.map(({ status, count, seed, damage }) => ({ status, count, seed, damage }));

const forced = (status: string, count: number) => ({ forcedProcs: [{ status, count }] });

describe('a hit’s procs of one status (BIBLE §8, ABA-95)', () => {
  it('tick each with its own +1 by default', () => {
    expect(dotsOf(forced('bleed', 2), false)).toEqual([
      { status: 'bleed', count: 2, seed: 40, damage: bleed(40) },
    ]);
  });

  it('tick as one stack of their seeds with one +1 with hitProcsTickAsOne (T-77)', () => {
    expect(dotsOf(forced('bleed', 2), true)).toEqual([
      { status: 'bleed', count: 1, seed: 80, damage: bleed(80) },
    ]);
  });

  it('are as likely as one came up, in expected value: a share of one changes nothing', () => {
    expect(dotsOf({ statusChance: 0.5 }, true)).toEqual(dotsOf({ statusChance: 0.5 }, false));
    expect(dotsOf({ statusChance: 0.5 }, true)[0]?.count).toBe(0.5);
  });

  it('are a stack of the whole count, or of one more, as likely as each (T-77)', () => {
    expect(dotsOf({ ...forced('bleed', 1), statusChance: 0.5 }, true)).toEqual([
      { status: 'bleed', count: 0.5, seed: 40, damage: bleed(40) },
      { status: 'bleed', count: 0.5, seed: 80, damage: bleed(80) },
    ]);
  });

  it('leave statuses that tick together on a pulse, which has one +1 already, as they are', () => {
    const zaps = forced('tesla-chain', 2);
    const electric = { damage: { electricity: 40 }, ...zaps };
    expect(dotsOf(electric, true)).toEqual(dotsOf(electric, false));
  });
});
