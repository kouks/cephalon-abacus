import { describe, expect, it } from 'vitest';

import { f32Product } from '@/resolve/dot/tick';
import { makeTarget } from '@/testing/hit';
import { procOf } from '@/testing/tick';

import type { EnemyState } from './enemyState';
import { nextPulse, pulseAt, pulsesStarted } from './pulse';
import type { Stack } from './statuses';

const { built } = procOf({ status: 'gas-cloud' });
const GAS = 'gas-cloud';

/** A Gas stack with a seed of 100 that lasts from 0 s to 6 s, or as the change says. */
const stackOf = (change: Partial<Stack> = {}): Stack => ({
  amount: 1,
  duration: 6,
  endsAt: 6,
  dot: { seed: 100, built, since: 0 },
  ...change,
});

const enemyAt = (at: number, stacks: readonly Stack[]): EnemyState => ({
  at,
  left: { overguard: 0, shield: 0, health: 1000 },
  statuses: new Map([[GAS, stacks]]),
});

/** What a pulse deals when it happens: the product of its attacker's side, before the enemy's. */
const tickOf = (state: EnemyState) => {
  const pulse = pulseAt(state, GAS, makeTarget());
  return { pulse, tick: pulse === undefined ? 0 : f32Product(pulse.attacker) };
};

describe('a pulse of stacks that tick together (BIBLE §8, T-51)', () => {
  it('ticks their seeds as one, with one +1: (3 × 100 + 1) × 0.5, not 3 × 50.5', () => {
    const { pulse, tick } = tickOf(enemyAt(2, [stackOf(), stackOf(), stackOf()]));
    expect([pulse?.seed, pulse?.share, pulse?.stacks.length]).toEqual([300, 1, 3]);
    expect(tick).toBe(150.5);
  });

  it('happens, in expected value, as likely as it has a stack: 1 − Π(1 − share)', () => {
    const half = stackOf({ amount: 0.5 });
    const { pulse, tick } = tickOf(enemyAt(2, [half, half]));
    expect(pulse?.share).toBe(0.75);
    expect((pulse?.share ?? 0) * tick).toBeCloseTo((100 + 0.75) * 0.5, 5);
  });

  it('counts a share above 1 as sure to be there, and all of its seed', () => {
    const { pulse } = tickOf(enemyAt(2, [stackOf({ amount: 1.5 })]));
    expect([pulse?.share, pulse?.seed]).toEqual([1, 150]);
  });

  it('takes neither a stack that has ended nor one without a seed, as the scenario puts on', () => {
    const ended = stackOf({ endsAt: 2 });
    const { amount, duration, endsAt } = stackOf();
    const bare = { amount, duration, endsAt };
    expect(tickOf(enemyAt(2, [ended, bare, stackOf()])).pulse?.stacks).toHaveLength(1);
    expect(tickOf(enemyAt(2, [ended, bare])).pulse).toBeUndefined();
  });

  it('lists its stacks, with how much of one each is and its seed', () => {
    const other = stackOf({ amount: 0.5, dot: { seed: 120, built, since: 0 } });
    const { pulse } = tickOf(enemyAt(2, [stackOf(), other]));
    expect(pulse?.stacks).toEqual([
      { share: 1, seed: 100 },
      { share: 0.5, seed: 120 },
    ]);
  });
});

describe('when pulses come', () => {
  it('start at once with a status’s first stack to tick, and not while one runs', () => {
    const state = enemyAt(2, [stackOf({ endsAt: 8, dot: { seed: 100, built, since: 2 } })]);
    const started = pulsesStarted(state, new Set());
    expect(started.next).toEqual([{ kind: 'pulseTick', at: 2, status: GAS }]);
    expect([...started.pulsing]).toEqual([GAS]);
    expect(pulsesStarted(state, new Set([GAS])).next).toEqual([]);
  });

  it('start for no status without a stack to tick', () => {
    expect(pulsesStarted(enemyAt(2, [stackOf({ endsAt: 2 })]), new Set()).next).toEqual([]);
  });

  it('start with no stack left from a pulse that stopped, which ticked its last on it', () => {
    const left = stackOf({ endsAt: 6 });
    expect(pulsesStarted(enemyAt(5.5, [left]), new Set()).next).toEqual([]);
    const landing = stackOf({ endsAt: 11.5, dot: { seed: 100, built, since: 5.5 } });
    expect(pulsesStarted(enemyAt(5.5, [left, landing]), new Set()).next).toEqual([
      { kind: 'pulseTick', at: 5.5, status: GAS },
    ]);
  });

  it('come a second apart while a stack lasts past the next, and stop when none does', () => {
    expect(nextPulse(enemyAt(4, [stackOf()]), GAS)).toEqual([
      { kind: 'pulseTick', at: 5, status: GAS },
    ]);
    expect(nextPulse(enemyAt(5, [stackOf()]), GAS)).toEqual([]);
  });
});
