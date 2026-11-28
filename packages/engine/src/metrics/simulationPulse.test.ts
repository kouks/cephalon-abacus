import { describe, expect, it } from 'vitest';

import { weapon } from '@abacus/data/testing/fixtures';

import { attackOf, measureBuild, simulateBuild } from '@/testing/metrics';

/** One Gas or Electricity stack of the test rifle's 40 ticks (40 + 1) × 0.5; it never crits. */
const ONE = 41 * 0.5;

/** One shot, and none for the next 100 s. */
const ONCE = { fireRate: 0.01 };

/** A shot of 40 that always inflicts these statuses on each of its pellets, and rolls none. */
const forcing = (statuses: readonly string[], change: object = {}) =>
  attackOf('normal', {
    damage: { gas: 40 },
    statusChance: 0,
    forcedProcs: statuses.map((status) => ({ status, count: 1 })),
    ...change,
  });

/** Two shots half a second apart, then a reload that outlasts the fight. */
const TWO_SHOTS = { ammo: { ...weapon.ammo, magazine: 2, reloadTime: 100 } };

const linesOf = (ticks: readonly { t: number; status: string; damage: number }[]) =>
  ticks.map(({ t, status, damage }) => `${t} ${status} ${damage}`);

describe('the stacks that tick together on the enemy’s pulse (BIBLE §8, T-51)', () => {
  it('tick as one number with one +1, a second apart: three of one shot, (3 × 40 + 1) × 0.5', () => {
    const attacks = [forcing(['gas-cloud'], { ...ONCE, multishot: 3 })];
    const { ticks } = simulateBuild({ attacks, scenario: { duration: 7 } });
    expect(ticks.map(({ t }) => t)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(ticks.map(({ damage }) => damage)).toEqual(Array.from({ length: 6 }, () => 60.5));
    expect(ticks[0]?.stacks).toEqual([
      { share: 1, seed: 40, tier: 0 },
      { share: 1, seed: 40, tier: 0 },
      { share: 1, seed: 40, tier: 0 },
    ]);
  });

  it('take a stack that comes while the pulse runs from its next pulse: 1, 2 × 5, then 1', () => {
    const attacks = [forcing(['gas-cloud'], { fireRate: 2 })];
    const fight = simulateBuild({ attacks, weaponChange: TWO_SHOTS, scenario: { duration: 8 } });
    expect(linesOf(fight.ticks)).toEqual([
      `0 gas-cloud ${ONE}`,
      ...[1, 2, 3, 4, 5].map((t) => `${t} gas-cloud ${81 * 0.5}`),
      `6 gas-cloud ${ONE}`,
    ]);
  });

  it('take a stack that comes at the moment of a pulse on that pulse: shots come first', () => {
    const attacks = [forcing(['gas-cloud'], { fireRate: 1 })];
    const fight = simulateBuild({ attacks, weaponChange: TWO_SHOTS, scenario: { duration: 8 } });
    expect(linesOf(fight.ticks)).toEqual([
      `0 gas-cloud ${ONE}`,
      ...[1, 2, 3, 4, 5].map((t) => `${t} gas-cloud ${81 * 0.5}`),
      `6 gas-cloud ${ONE}`,
    ]);
  });

  it('stop with their last stack, and the next stack starts a pulse of its own, at once', () => {
    const attacks = [forcing(['gas-cloud'], { fireRate: 0.1 })];
    const fight = simulateBuild({ attacks, weaponChange: TWO_SHOTS, scenario: { duration: 12 } });
    expect(fight.ticks.map(({ t }) => t)).toEqual([0, 1, 2, 3, 4, 5, 10, 11]);
  });

  it('keep one pulse for each status: Gas and Electricity apart, and a bleed on its own', () => {
    const attacks = [forcing(['gas-cloud', 'tesla-chain', 'bleed'], ONCE)];
    const { ticks } = simulateBuild({ attacks, scenario: { duration: 1.5 } });
    expect(linesOf(ticks)).toEqual([
      `0 gas-cloud ${ONE}`,
      `0 tesla-chain ${ONE}`,
      `1 bleed ${Math.fround(41 * Math.fround(0.35))}`,
      `1 gas-cloud ${ONE}`,
      `1 tesla-chain ${ONE}`,
    ]);
  });

  it('are at most Gas’s 10: twelve pellets’ stacks tick (10 × 40 + 1) × 0.5', () => {
    const attacks = [forcing(['gas-cloud'], { ...ONCE, multishot: 12 })];
    const { ticks } = simulateBuild({ attacks, scenario: { duration: 0.5 } });
    expect(ticks.map(({ damage, stacks }) => [damage, stacks.length])).toEqual([[200.5, 10]]);
  });

  it('share one +1 in expected value too, as likely as any: less than the closed form’s', () => {
    const attacks = [forcing([], { ...ONCE, statusChance: 0.5, multishot: 2 })];
    const { dot } = simulateBuild({ attacks, scenario: { duration: 7 } });
    expect(dot).toBeCloseTo(6 * (40 + 0.75) * 0.5, 4);
    expect(measureBuild({ attacks }).dot.perShot).toBeCloseTo(6 * (40 + 1) * 0.5, 9);
  });
});
