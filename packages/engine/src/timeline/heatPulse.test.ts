import { describe, expect, it } from 'vitest';

import type { Assumptions } from '@/assumptions';
import { f32Product } from '@/resolve/dot/tick';
import { add, mod } from '@/testing/build';
import { makeTarget } from '@/testing/hit';
import { procOf } from '@/testing/tick';

import type { EnemyState } from './enemyState';
import { nextPulse, pulseAt } from './pulse';
import type { Stack } from './statuses';

const HEAT = 'ignite';
const ELEMENTALIST = mod('elementalist', [add('status.damage', 0.9)]);
const heated = (value: number) =>
  mod(`heat-${String(value * 100)}`, [add('damage.element.heat', value)]);

type Source = {
  readonly modules?: readonly { readonly id: string }[];
  readonly assumptions?: Partial<Assumptions>;
};

/** A Heat stack with a seed of 100, from a build with these modules, lasting from 0 s to 6 s. */
const stackOf = ({ modules = [], assumptions = {} }: Source = {}): Stack => ({
  amount: 1,
  duration: 6,
  endsAt: 6,
  dot: { seed: 100, built: procOf({ status: HEAT, modules, assumptions }).built, since: 0 },
});

const enemyAt = (at: number, stacks: readonly Stack[]): EnemyState => ({
  at,
  left: { overguard: 0, shield: 0, health: 1000 },
  statuses: new Map([[HEAT, stacks]]),
});

/** The pulse at a time, and what it deals before the enemy's side. */
const pulseOf = (state: EnemyState) => {
  const pulse = pulseAt(state, HEAT, makeTarget());
  return { pulse, tick: pulse === undefined ? 0 : f32Product(pulse.attacker) };
};

describe('Heat’s merged instance on its pulse (BIBLE §8, ABA-79)', () => {
  it('ticks at the moment its stacks end, as one proc does: at 1 s to 6 s', () => {
    expect(pulseOf(enemyAt(6, [stackOf()])).tick).toBeCloseTo(101 * 0.5, 5);
    expect(pulseOf(enemyAt(7, [stackOf()])).pulse).toBeUndefined();
    expect(nextPulse(enemyAt(5, [stackOf()]), HEAT)).toEqual([
      { kind: 'pulseTick', at: 6, status: HEAT },
    ]);
    expect(nextPulse(enemyAt(6, [stackOf()]), HEAT)).toEqual([]);
  });

  it('keeps each stack’s own status damage, which isn’t inherited: 100 + 190, and one +1', () => {
    const { pulse, tick } = pulseOf(enemyAt(2, [stackOf(), stackOf({ modules: [ELEMENTALIST] })]));
    expect(pulse?.stacks.map(({ seed }) => seed)).toEqual([100, 190]);
    expect(tick).toBeCloseTo((290 + 1) * 0.5, 4);
  });

  it('takes its first stack’s Heat bonus, whichever comes after (Heat inherit, T-13)', () => {
    const sixty = stackOf({ modules: [heated(0.6)] });
    const ninety = stackOf({ modules: [heated(0.9)] });
    expect(pulseOf(enemyAt(2, [sixty, ninety])).tick).toBeCloseTo(201 * 0.5 * 1.6, 4);
    expect(pulseOf(enemyAt(2, [ninety, sixty])).tick).toBeCloseTo(201 * 0.5 * 1.9, 4);
  });

  it('ticks each stack with its own bonuses without pulseTakesFirstBonuses', () => {
    const assumptions = { pulseTakesFirstBonuses: false };
    const sixty = stackOf({ modules: [heated(0.6)], assumptions });
    const ninety = stackOf({ modules: [heated(0.9)] });
    const { pulse, tick } = pulseOf(enemyAt(2, [sixty, ninety]));
    expect(pulse?.stacks[1]?.seed).toBeCloseTo((100 * 1.9) / 1.6, 9);
    expect(tick).toBeCloseTo((100 + (100 * 1.9) / 1.6 + 1) * 0.5 * 1.6, 4);
  });
});
