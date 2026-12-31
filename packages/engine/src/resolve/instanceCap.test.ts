import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import type { Factor } from '@/trace/hitTrace';
import { attackOf, measureBuild, simulateBuild } from '@/testing/metrics';

import { instanceCapped, MOST } from './instanceCap';

const ON = { instancesCapped: true };
const BIG = 1e11;

const productOf = (factors: readonly Factor[]) =>
  factors.reduce((product, { value }) => product * value, 1);

const capIn = (factors: readonly Factor[]) => factors.find(({ name }) => name === 'instanceCap');

/** A shot that bleeds, of this much Impact, so big that its Slash passes the cap too. */
const shotOf = (impact: number) =>
  attackOf('normal', {
    damage: { impact },
    fireRate: 0.05,
    statusChance: 0,
    forcedProcs: [{ status: 'bleed', count: 1 }],
  });

const fight = (impact: number, instancesCapped = true) =>
  simulateBuild({
    attacks: [shotOf(impact)],
    scenario: { duration: 5, mode: 'montecarlo', runs: 1 },
    assumptions: { instancesCapped },
  });

/** A Harmony's heavy attack, whose bleed lands every tick at once. */
const harmony = (impact: number) => ({
  attacks: [
    {
      ...shotOf(impact),
      id: 'heavy',
      trigger: 'charge',
      chargeTime: 0.5,
      afterCharge: 'fireDelay',
      flags: ['heavy'],
    },
  ],
  weaponChange: {
    melee: { range: 2.9, comboDuration: 5, followThrough: 0.6, stanceClass: 'heavy-blade' },
    perkHooks: ['weapon.harmony.collapse'],
  },
});

describe('the most one damage instance deals (BIBLE §10, ABA-665)', () => {
  it('caps each crit tier on its own', () => {
    const tierOf = (tier: number, total: number) => ({
      ...{ tier, chance: 0.5, total },
      perType: new Map([['heat' as const, total]]),
    });
    const { tiers, factors } = instanceCapped([tierOf(0, 1e9), tierOf(1, 4e9)], ON);
    expect(tiers.map(({ total }) => Math.round(total))).toEqual([1e9, 2_147_483_647]);
    expect(Math.round(must(tiers[1]?.perType.get('heat'), 'Its Heat'))).toBe(MOST);
    expect(factors[0]?.value).toBeCloseTo((1e9 + MOST) / 5e9, 12);
  });

  it('caps a hit and each tick apart, and the trace names what it cut', () => {
    const { trace, ticks } = fight(BIG);
    const { perType, factors } = must(trace[0], 'The shot');
    expect(Math.round(must(perType.get('impact'), 'Its Impact'))).toBe(MOST);
    expect(capIn(factors)?.value).toBeLessThan(1);
    expect(ticks.length).toBeGreaterThan(1);
    for (const tick of ticks) {
      expect(Math.round(tick.damage)).toBe(MOST);
      // The attacker's side is rounded to 32-bit floats, its factors aren't.
      expect(productOf(tick.factors) / MOST).toBeCloseTo(1, 6);
    }
  });

  it('leaves what is below it alone, with no factor', () => {
    const [on, off] = [fight(1e9), fight(1e9, false)];
    expect(on.trace).toEqual(off.trace);
    expect(on.ticks).toEqual(off.ticks);
    expect(on.trace.some(({ factors }) => capIn(factors) !== undefined)).toBe(false);
  });

  it('deals them in full with the assumption off', () => {
    const { trace, ticks } = fight(BIG, false);
    expect(must(trace[0]?.perType.get('impact'), 'Its Impact')).toBeGreaterThan(MOST);
    expect(must(ticks[0], 'A tick').damage).toBeGreaterThan(MOST);
  });

  it('caps the ticks a Harmony lands at once as the one number they are', () => {
    const setup = harmony(2e9);
    const { ticks } = simulateBuild({ ...setup, scenario: { duration: 5, runs: 1 } });
    expect(ticks.map(({ damage }) => Math.round(damage))).toEqual([MOST]);
    const dot = must(measureBuild(setup).trace[0]?.dots[0], 'Its Slash');
    expect(Math.round(dot.damage * dot.times.length)).toBe(MOST);
    expect(productOf(dot.factors) / dot.damage).toBeCloseTo(1, 6);
  });
});
