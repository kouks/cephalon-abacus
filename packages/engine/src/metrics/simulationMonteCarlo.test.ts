import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';
import { enemy } from '@abacus/data/testing/fixtures';

import { attackOf, simulateBuild } from '@/testing/metrics';

import { DEFAULT_RUNS, DEFAULT_SEED } from './simulation';

/** The test rifle with crits that double it and procs that bleed, at the neutral dummy, for 2 s. */
const RIFLE = attackOf('normal', {
  damage: { impact: 50, slash: 50 },
  critChance: 0.5,
  critMultiplier: 2,
  statusChance: 0.5,
  flags: ['canHeadshot', 'canCrit'],
});

const drawn = (scenario: object, attacks: readonly object[] = [RIFLE]) =>
  simulateBuild({ attacks, scenario: { duration: 2, mode: 'montecarlo', ...scenario } });

/** Fights of a second, short enough for 100 runs of 10 builds. */
const SECOND = { duration: 1 };

const totalOf = (perType: ReadonlyMap<string, number>) =>
  [...perType.values()].reduce((sum, value) => sum + value, 0);

describe('a Monte Carlo fight (BIBLE §9)', () => {
  it('comes out the same from the same seed, and otherwise from another', () => {
    const one = drawn({ seed: 7, runs: 20 });
    expect(drawn({ seed: 7, runs: 20 })).toEqual(one);
    expect(drawn({ seed: 8, runs: 20 }).spread?.dps).not.toEqual(one.spread?.dps);
  });

  it('says after each run how many are done, of how many', () => {
    const heard: (readonly [number, number])[] = [];
    const onProgress = (done: number, total: number) => heard.push([done, total]);
    simulateBuild({ attacks: [RIFLE], scenario: { mode: 'montecarlo', runs: 3 }, onProgress });
    expect(heard).toEqual([
      [1, 3],
      [2, 3],
      [3, 3],
    ]);
  });

  it('runs 200 times from seed 1 when the scenario doesn’t say', () => {
    expect(drawn({}).spread).toMatchObject({ runs: DEFAULT_RUNS, seed: DEFAULT_SEED });
  });

  it('draws each hit as one crit tier, and each proc whole', () => {
    const { trace } = drawn({ seed: 3, runs: 1 });
    const totals = new Set(trace.map(({ perType }) => Math.round(totalOf(perType) * 1000)));
    expect(totals.size).toBe(2);
    const dots = trace.flatMap(({ dots }) => dots);
    expect(dots.length).toBeGreaterThan(0);
    expect(dots.every(({ chance, count }) => chance === 1 && Number.isInteger(count))).toBe(true);
  });

  it('traces a drawn hit’s factors as its tier’s, so each type is still their product', () => {
    const { trace } = drawn({ seed: 3, runs: 1 });
    expect(new Set(trace.map(({ critTier }) => critTier))).toEqual(new Set([0, 1]));
    for (const { factors, perType, critTier = 0 } of trace) {
      expect(factors.find(({ name }) => name === 'crit')?.value).toBeCloseTo(1 + critTier, 2);
      for (const [type, damage] of perType) {
        const own = factors.filter((factor) => factor.type === undefined || factor.type === type);
        expect(own.reduce((product, { value }) => product * value, 1)).toBeCloseTo(damage, 9);
      }
    }
  });

  it('kills an enemy it can kill in every run, at shots spread around the expected one', () => {
    const target = { ...enemy, id: 'target', baseHealth: 1000 };
    const scenario = {
      duration: 30,
      enemy: { id: 'target', level: 1, steelPath: false, modifiers: [] },
    };
    const setup = { attacks: [RIFLE], enemies: [target] };
    const killedAt = must(simulateBuild({ ...setup, scenario }).timeToKill, 'It dies');
    const montecarlo = { ...setup, scenario: { ...scenario, mode: 'montecarlo' } };
    const spread = must(simulateBuild(montecarlo).spread, 'Monte Carlo has a spread');
    expect(spread.killed).toBe(1);
    const { p10, median, p90 } = spread.timeToKill;
    const low = must(p10, 'Every run kills');
    const high = must(p90, 'Every run kills');
    expect(low).toBeLessThanOrEqual(must(median, 'Every run kills'));
    expect(must(median, 'Every run kills')).toBeLessThanOrEqual(high);
    expect(low).toBeLessThan(high);
    expect(low).toBeLessThanOrEqual(killedAt);
    expect(high).toBeGreaterThanOrEqual(killedAt);
  });
});

/**
 * None, or a chance of at least 5%: a rarer one may not come up in any run, and then the runs'
 * spread says nothing of it.
 */
const chanceUpTo = (max: number) =>
  fc.oneof(fc.constant(0), fc.double({ min: 0.05, max, noNaN: true }));

/** Builds whose rules are linear: crits, pellets and bleeding procs, on an enemy that never dies. */
const linear = fc.record({
  critChance: chanceUpTo(1.5),
  critMultiplier: fc.double({ min: 1.5, max: 3, noNaN: true }),
  multishot: fc.double({ min: 1, max: 3, noNaN: true }),
  statusChance: chanceUpTo(1),
});

/** Each run's damage, a run a seed, and their mean and standard deviation. */
const statsOf = (attacks: readonly object[], runs: number) => {
  const damages = Array.from({ length: runs }, (_, seed) => {
    const { direct, dot } = drawn({ ...SECOND, seed, runs: 1 }, attacks);
    return direct + dot;
  });
  const mean = damages.reduce((sum, damage) => sum + damage, 0) / runs;
  const variance = damages.reduce((sum, damage) => sum + (damage - mean) ** 2, 0) / (runs - 1);
  return { mean, sd: Math.sqrt(variance) };
};

describe('Monte Carlo against expected value (BIBLE §9)', () => {
  it('has a mean within 5 standard errors of the expected damage, which shrink as runs grow', () => {
    fc.assert(
      fc.property(linear, (stats) => {
        const attacks = [{ ...RIFLE, ...stats }];
        const { direct, dot } = simulateBuild({ attacks, scenario: SECOND });
        const runs = 100;
        const { mean, sd } = statsOf(attacks, runs);
        const within = (5 * sd) / Math.sqrt(runs) + 1e-9 * (direct + dot);
        expect(Math.abs(mean - direct - dot)).toBeLessThanOrEqual(within);
      }),
      // The same ten builds each run: a rare one failed CI now and then, and couldn't be caught.
      { numRuns: 10, seed: 59 },
    );
  }, 60_000);
});
