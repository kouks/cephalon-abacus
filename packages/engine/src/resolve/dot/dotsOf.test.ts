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

const namesOf = (factors: readonly { readonly name: string }[]) => factors.map(({ name }) => name);

const productOf = (factors: readonly { readonly value: number }[]) =>
  factors.reduce((product, { value }) => product * value, 1);

describe('what a DoT’s seed is made of (ABA-340)', () => {
  it('is the hit’s factors it kept, × its crit tier’s multiplier, × the procs its stack sums', () => {
    const attack = { damage: { slash: 40 }, critChance: 0.5, critMultiplier: 2, statusChance: 0 };
    const { dots } = hit({
      attack: { ...attack, ...forced('bleed', 2) },
      assumptions: { hitProcsTickAsOne: true },
    }).trace;
    const made = dots.map(({ seed, made: { kept, tier, procs } }) => ({
      kept: namesOf(kept),
      tier,
      procs,
      off: Math.abs(productOf(kept) * tier * procs - seed),
    }));
    expect(made.map(({ procs }) => procs)).toEqual([2, 2]);
    expect(made[0]?.tier).toBe(1);
    // The crit multiplier as the game rounds it.
    expect(made[1]?.tier).toBeCloseTo(2, 3);
    expect(made[0]?.kept).toContain('base');
    expect(made.every(({ off }) => off < 1e-9)).toBe(true);
  });
});
