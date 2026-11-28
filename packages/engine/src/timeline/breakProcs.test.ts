import { describe, expect, it } from 'vitest';

import type { LayersLeft } from '@/resolve/applyHit';
import { add, makeLibrary, mod } from '@/testing/build';
import { makeFaction, makeTarget } from '@/testing/hit';
import { fightOn, procOf } from '@/testing/tick';

import type { Outcomes } from './breakProcs';
import { breakProcs } from './breakProcs';
import type { EnemyState } from './enemyState';
import { addStack, NO_STATUSES } from './statuses';
import { statusRuleOf } from './statusRules';

const library = makeLibrary([]);

/** An enemy at 3 s with 100 shields at most and 50 left, and so many Magnetic stacks. */
const magnetized = (stacks: number, left: Partial<LayersLeft> = { shield: 50 }): EnemyState => ({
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

const FIGHT = { ...fightOn(), most: { overguard: 400, shield: 100, health: 1000 } };
const BROKEN: Outcomes = [[1, { overguard: 0, shield: 0, health: 990 }]];

/** The procs a break gives, from the test rifle with these modules on this target. */
const procsOf = (state: EnemyState, outcomes: Outcomes, change: object = {}) => {
  const { built } = procOf({ status: 'tesla-chain', ...change });
  return breakProcs(state, outcomes, { built, fight: { ...FIGHT, ...change } });
};

describe('what breaking shields with Magnetic stacks on gives the enemy (BIBLE §8)', () => {
  it('is an Electricity stack whose seed is 1% of the most shields per Magnetic stack', () => {
    const [proc, ...others] = procsOf(magnetized(3), BROKEN);
    expect(others).toEqual([]);
    expect(proc).toMatchObject({ status: 'tesla-chain', at: 3, amount: 1, duration: 6 });
    expect(proc?.dot?.seed).toBeCloseTo(0.01 * 3 * 100, 12);
    expect(proc?.dot?.since).toBe(3);
  });

  it('has status damage and faction in its seed, which its ticks count again', () => {
    const elementalist = mod('elementalist', [add('status.damage', 0.9)]);
    const bane = mod('bane', [add('damage.faction.grineer', 0.3)]);
    const target = makeTarget({ faction: makeFaction({ factionModGroup: 'grineer' }) });
    const [proc] = procsOf(magnetized(3), BROKEN, { modules: [elementalist, bane], target });
    expect(proc?.dot?.seed).toBeCloseTo(3 * 1.9 * 1.3, 9);
  });

  it('lasts as long as status duration makes it', () => {
    const agony = mod('agony', [add('status.duration', 1)]);
    expect(procsOf(magnetized(3), BROKEN, { modules: [agony] })[0]?.duration).toBe(12);
  });

  it('is as much of one as the hit is likely to break the shields', () => {
    const outcomes: Outcomes = [
      [0.25, { overguard: 0, shield: 0, health: 990 }],
      [0.75, { overguard: 0, shield: 20, health: 1000 }],
    ];
    expect(procsOf(magnetized(3), outcomes)[0]?.amount).toBe(0.25);
  });

  it('comes of Overguard too, a share of its most', () => {
    const [proc] = procsOf(magnetized(2, { overguard: 30 }), BROKEN);
    expect(proc?.dot?.seed).toBeCloseTo(0.01 * 2 * 400, 12);
  });

  it('is nothing without Magnetic stacks, or when no shields were left to break', () => {
    expect(procsOf(magnetized(0), BROKEN)).toEqual([]);
    expect(procsOf(magnetized(3, { shield: 0 }), BROKEN)).toEqual([]);
  });

  it('is nothing once the Magnetic stacks have ended', () => {
    expect(procsOf({ ...magnetized(3), at: 9 }, BROKEN)).toEqual([]);
  });

  it('brings no +1 of its own if breakProcHasOne is off: a seed 1 less', () => {
    const [proc] = procsOf(magnetized(3), BROKEN, { assumptions: { breakProcHasOne: false } });
    expect(proc?.dot?.seed).toBeCloseTo(3 - 1, 12);
  });
});
