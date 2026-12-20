import { describe, expect, it } from 'vitest';

import type { CollectedRefill } from '@/build/types';
import { drawingRoller, EXPECTED_ROLLER } from '@/resolve/roller';

import type { Cycle } from './cycle';
import { refilledAfter } from './refills';
import { advance, type CycleState } from './weaponCycle';

/** 4 shots a second, 10 to a magazine of 20 rounds, 2 s to reload. */
const CYCLE: Cycle = {
  charge: 0,
  burst: { count: 1, delay: 0 },
  delay: 0.25,
  magazine: 10,
  rounds: 20,
  reload: 2,
  hidesDelay: false,
};
const SPENT: CycleState = { left: 4, fired: 0, shots: 6 };
const source = { id: 'penance', name: 'Penance' };
const INSTANT: CollectedRefill = { trigger: 'onKill', chance: 0.5, source };
const ROUNDS: CollectedRefill = { trigger: 'onKill', rounds: 4, source };
const HALF: CollectedRefill = { trigger: 'onKill', share: 0.5, source };

const comes = drawingRoller(() => 0);
const fails = drawingRoller(() => 0.99);

const after = (refill: CollectedRefill, { state = SPENT, roller = comes, kills = 1 } = {}) =>
  refilledAfter(state, {
    refills: [refill],
    met: new Map([['onKill', kills]]),
    at: 3,
    roller,
    cycle: () => CYCLE,
  });

describe('a refill of the magazine (ABA-559)', () => {
  it('fills it, as likely as its chance, and starts its shots again', () => {
    expect(after(INSTANT)).toEqual({
      cycle: { left: 10, fired: 0, shots: 0 },
      refilled: [{ at: 3, source, times: 1 }],
    });
    expect(after(INSTANT, { roller: fails })).toEqual({ cycle: SPENT, refilled: [] });
  });

  it('puts a share of the magazine back: half of 20 rounds, 5 shots (ABA-642)', () => {
    expect(after(HALF)).toEqual({
      cycle: { left: 9, fired: 0, shots: 1 },
      refilled: [{ at: 3, source, times: 1, rounds: 10 }],
    });
  });

  it('puts some rounds back, each worth the shots it fires, up to a full magazine', () => {
    expect(after(ROUNDS).cycle).toEqual({ left: 6, fired: 0, shots: 4 });
    expect(after(ROUNDS, { state: { ...SPENT, left: 9 } }).cycle.left).toBe(10);
  });

  it('changes nothing during a reload, in an Incarnon form, or without its trigger', () => {
    const reloading: CycleState = { left: 0, fired: 0, shots: 0, isReloading: true };
    expect(after(INSTANT, { state: reloading })).toEqual({ cycle: reloading, refilled: [] });
    expect(after(INSTANT, { kills: 0 })).toEqual({ cycle: SPENT, refilled: [] });
    const inForm = refilledAfter(SPENT, {
      refills: [INSTANT],
      met: new Map([['onKill', 1]]),
      at: 3,
      roller: comes,
      cycle: () => undefined,
    });
    expect(inForm).toEqual({ cycle: SPENT, refilled: [] });
  });

  it('comes before a reload that is due, which the next shot then takes the place of', () => {
    const state: CycleState = { left: 10, fired: 0, shots: 0 };
    const next = (cycle: Cycle) =>
      advance(cycle, { state, event: { kind: 'reloadStart', at: 5 } }, comes).next;
    expect(next(CYCLE)).toEqual([{ kind: 'fire', at: 5, weight: 1 }]);
    expect(next({ ...CYCLE, hidesDelay: true })).toEqual([{ kind: 'fire', at: 5.25, weight: 1 }]);
  });

  it('makes the next reload shorter in expected value, by how likely one came', () => {
    const { cycle } = after(INSTANT, { roller: EXPECTED_ROLLER });
    expect(cycle).toMatchObject({ left: 4, refillOdds: Math.log(2) });
    const event = { kind: 'reloadStart', at: 0 } as const;
    const { next } = advance(CYCLE, { state: { ...cycle, left: 0 }, event }, EXPECTED_ROLLER);
    // ln 2 refills a magazine: 1 ÷ ln 2 magazines between reloads.
    expect(next).toEqual([{ kind: 'reloadEnd', at: 2 * Math.log(2), share: Math.log(2) }]);
  });
});
