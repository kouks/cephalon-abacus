import { describe, expect, it } from 'vitest';

import { fightOn, procOf } from '@/testing/tick';

import type { EnemyState } from './enemyState';
import { stateOf } from './enemyState';
import { branchesOf, gateShare, opened } from './gate';
import { landTick } from './landTick';

/** A bleed with a seed of 100: (100 + 1) × 0.35. */
const BLEED = 101 * 0.35;

/** An enemy at 3 s with no shields left, 1,000 health, and the gate's window as likely as this. */
const brokenAt = (share: number): EnemyState => ({
  ...stateOf({ overguard: 0, shield: 0, health: 1000 }, 3),
  ...(share > 0 ? { gate: { until: 3.1, share } } : {}),
});

describe('the shield gate’s window (BIBLE §10, T-49)', () => {
  it('opens for 0.1 s when shields break, as likely as they did', () => {
    const state = opened(brokenAt(0), 0.25);
    expect(state.gate).toEqual({ until: 3.1, share: 0.25 });
    expect(gateShare(state)).toBe(0.25);
    expect(gateShare({ ...state, at: 3.1 })).toBe(0);
  });

  it('stays as likely when it opens again, and lasts as long as the new one', () => {
    const again = opened({ ...brokenAt(0.25), at: 3.05 }, 0.5);
    expect(again.gate?.share).toBe(0.75);
    expect(again.gate?.until).toBeCloseTo(3.15, 9);
    expect(opened(brokenAt(0.75), 0.5).gate?.share).toBe(1);
  });

  it('stays shut when nothing broke', () => {
    expect(opened(brokenAt(0), 0)).toEqual(brokenAt(0));
  });

  it('is two ways to find the enemy in expected value: gated, and with the shields left elsewhere', () => {
    const { defence } = fightOn();
    const state = { ...brokenAt(0.25), left: { overguard: 0, shield: 30, health: 1000 } };
    const ways = branchesOf(state, defence);
    expect(ways.map(({ weight, defence: met }) => [weight, met.gated, met.left.shield])).toEqual([
      [0.25, true, 0],
      [0.75, false, 40],
    ]);
    expect(branchesOf(brokenAt(1), defence).map(({ weight }) => weight)).toEqual([1]);
    expect(branchesOf(brokenAt(0), defence)[0]?.defence.gated).toBe(false);
  });
});

describe('a tick in the shield gate’s window (T-49)', () => {
  it('puts 5% of itself on health, as the gate factor says', () => {
    const { ticks, state } = landTick(brokenAt(1), procOf(), fightOn());
    expect(ticks.map(({ layer }) => layer)).toEqual(['health']);
    expect(ticks[0]?.damage).toBeCloseTo(BLEED * 0.05, 5);
    expect(ticks[0]?.factors.at(-1)).toMatchObject({ name: 'gate', value: 0.05 });
    expect(state.left.health).toBeCloseTo(1000 - BLEED * 0.05, 5);
  });

  it('puts all of itself on health once the window shuts', () => {
    const { ticks } = landTick({ ...brokenAt(1), at: 3.1 }, procOf(), fightOn());
    expect(ticks[0]?.damage).toBeCloseTo(BLEED, 5);
  });

  it('is a tick of each way in expected value, as much of one as each way is likely', () => {
    const { ticks, state } = landTick(brokenAt(0.25), procOf(), fightOn());
    expect(ticks.map(({ share }) => share)).toEqual([0.25, 0.75]);
    expect(state.left.health).toBeCloseTo(1000 - 0.25 * BLEED * 0.05 - 0.75 * BLEED, 5);
  });
});
