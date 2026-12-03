import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import type { LayersLeft } from '@/resolve/applyHit';
import { attackerSide, product } from '@/resolve/dot/tick';
import { add, makeLibrary, mod } from '@/testing/build';
import { makeFaction, makeTarget } from '@/testing/hit';
import { fightOn, procOf } from '@/testing/tick';

import { afterBreaks } from './breakProcs';
import type { Broken, Outcomes } from './broken';
import { bothBroken, brokenBy, NOTHING_BROKEN } from './broken';
import type { EnemyState } from './enemyState';
import { addStack, NO_STATUSES } from './statuses';
import { statusRuleOf } from './statusRules';

const library = makeLibrary([]);

/** An enemy at 3 s whose shields have just broken, with 1,000 health and so many Magnetic stacks. */
const magnetized = (stacks: number, left: Partial<LayersLeft> = {}): EnemyState => ({
  at: 3,
  left: { overguard: 0, shield: 0, health: 1000, ...left },
  statuses:
    stacks === 0
      ? NO_STATUSES
      : addStack(
          NO_STATUSES,
          { status: 'disrupt', at: 3, amount: stacks, duration: 6 },
          statusRuleOf('disrupt', library),
        ),
});

/** 4,800 Overguard and 2,400 shields at most: a tick of 10 per Magnetic stack on shields. */
const FIGHT = { ...fightOn(), most: { overguard: 4800, shield: 2400, health: 1000 } };
const SHIELDS: Broken = { overguard: 0, shield: 1 };

/** What the break gives, from the test rifle with these modules on this target. */
const breakOf = (state: EnemyState, broken: Broken, change: object = {}) => {
  const { built } = procOf({ status: 'tesla-chain', ...change });
  return afterBreaks(state, broken, { built, fight: { ...FIGHT, ...change } });
};

const electricityOf = ({ statuses }: EnemyState) => statuses.get('tesla-chain') ?? [];

describe('how likely a hit broke a layer', () => {
  const before = { overguard: 0, shield: 50, health: 1000 };

  it('is the share of its outcomes that leave none of the layer it had', () => {
    const outcomes: Outcomes = [
      [0.25, { overguard: 0, shield: 0, health: 990 }],
      [0.75, { overguard: 0, shield: 20, health: 1000 }],
    ];
    expect(brokenBy(before, outcomes)).toEqual({ overguard: 0, shield: 0.25 });
    expect(brokenBy({ ...before, shield: 0 }, outcomes)).toEqual(NOTHING_BROKEN);
  });

  it('adds up over a trigger pull’s pellets, to at most surely', () => {
    expect(bothBroken({ overguard: 0, shield: 0.75 }, { overguard: 0.5, shield: 0.5 })).toEqual({
      overguard: 0.5,
      shield: 1,
    });
  });
});

describe('what breaking shields with Magnetic on gives the enemy (BIBLE §8, T-49)', () => {
  it('is a hit of 2 × round(the stacks × the most shields ÷ 240), on health, which it wears', () => {
    const { state, ticks } = breakOf(magnetized(3), SHIELDS);
    const [hit, ...others] = ticks;
    expect(others).toEqual([]);
    expect(hit).toMatchObject({
      t: 3,
      status: 'tesla-chain',
      share: 1,
      stacks: [],
      layer: 'health',
    });
    expect([hit?.seed, hit?.damage]).toEqual([60, 60]);
    expect(state.left.health).toBe(1000 - 60);
  });

  it('rounds the tick before it doubles it: 3 stacks of 100 shields tick 1, a hit of 2', () => {
    const fight = { ...FIGHT, most: { ...FIGHT.most, shield: 100 } };
    const { built } = procOf({ status: 'tesla-chain' });
    expect(afterBreaks(magnetized(3), SHIELDS, { built, fight }).ticks[0]?.seed).toBe(2);
  });

  it('is a proc of that seed too, which lands now and lasts as Electricity does', () => {
    const [proc] = electricityOf(breakOf(magnetized(3), SHIELDS).state);
    expect(proc).toMatchObject({ amount: 1, duration: 6, endsAt: 9 });
    expect(proc?.dot?.seed).toBe(60);
    expect(proc?.dot?.since).toBe(3);
  });

  it('has status damage and faction in it, and is its proc’s seed, which ticks multiply again', () => {
    const elementalist = mod('elementalist', [add('status.damage', 0.9)]);
    const bane = mod('bane', [add('damage.faction.grineer', 0.3)]);
    const target = makeTarget({ faction: makeFaction({ factionModGroup: 'grineer' }) });
    const change = { modules: [elementalist, bane], target };
    const { state, ticks } = breakOf(magnetized(3), SHIELDS, change);
    const hit = 60 * 1.3 * 1.9;
    expect(ticks[0]?.seed).toBeCloseTo(hit, 9);
    expect(electricityOf(state)[0]?.dot?.seed).toBeCloseTo(hit, 9);
    const wikis = { ...change, assumptions: { statusDamageOnTheOne: true } };
    const [proc] = electricityOf(breakOf(magnetized(3), SHIELDS, wikis).state);
    expect(proc?.dot?.seed).toBeCloseTo(hit + 1 / 1.9 - 1, 9);
  });

  it('gives a proc that ticks (hit × status damage + 1) × the rest, whichever rule ticks have', () => {
    const elementalist = mod('elementalist', [add('status.damage', 0.9)]);
    const ticks = [true, false].map((statusDamageOnTheOne) => {
      const change = { modules: [elementalist], assumptions: { statusDamageOnTheOne } };
      const { built, dot } = procOf({ status: 'tesla-chain', ...change });
      const [proc] = electricityOf(breakOf(magnetized(3), SHIELDS, change).state);
      const seed = must(proc?.dot, 'A proc that ticks').seed;
      const { procTotals, assumptions } = built;
      return product(attackerSide(dot, seed, { procTotals, assumptions, target: FIGHT.target }));
    });
    const hit = 60 * 1.9;
    expect(ticks[0]).toBeCloseTo((hit * 1.9 + 1) * 0.5, 9);
    expect(ticks[1]).toBeCloseTo((hit * 1.9 + 1) * 0.5, 9);
  });

  it('gives a proc that lasts as long as status duration makes it', () => {
    const agony = mod('agony', [add('status.duration', 1)]);
    const [proc] = electricityOf(breakOf(magnetized(3), SHIELDS, { modules: [agony] }).state);
    expect(proc?.duration).toBe(12);
  });

  it('is as much of each as the break is likely, in expected value', () => {
    const { state, ticks } = breakOf(magnetized(3), { overguard: 0, shield: 0.25 });
    expect(ticks[0]?.share).toBe(0.25);
    expect(electricityOf(state)[0]?.amount).toBe(0.25);
    expect(state.left.health).toBe(1000 - 0.25 * 60);
  });

  it('comes of Overguard too, a share of its most', () => {
    expect(breakOf(magnetized(2), { overguard: 1, shield: 0 }).ticks[0]?.seed).toBe(80);
  });

  it('is nothing without Magnetic stacks, once they have ended, or without a break', () => {
    expect(breakOf(magnetized(0), SHIELDS).ticks).toEqual([]);
    expect(breakOf({ ...magnetized(3), at: 9 }, SHIELDS).ticks).toEqual([]);
    expect(breakOf(magnetized(3), NOTHING_BROKEN).ticks).toEqual([]);
  });

  it('gives a proc that brings no +1 of its own if breakProcHasOne is off: a seed 1 less', () => {
    const { state } = breakOf(magnetized(3), SHIELDS, { assumptions: { breakProcHasOne: false } });
    expect(electricityOf(state)[0]?.dot?.seed).toBe(59);
  });
});
