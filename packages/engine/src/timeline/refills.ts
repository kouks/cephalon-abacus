import type { CollectedRefill } from '@/build/types';
import type { Roller } from '@/resolve/roller';

import type { Cycle } from './cycle';
import type { Refilled } from './marks';
import type { CycleState } from './weaponCycle';
import { givingOf, type Met } from './switches';

type Coming = Pick<Refilled, 'times' | 'rounds'>;

/** A magazine with less of a shot, in expected value, is empty: ever smaller shares never end. */
const EMPTY = 0.01;

/**
 * The magazine after a refill, which doesn't reload it: a full one, or some rounds more. One that
 * only might have come, in expected value, leaves the rounds and makes the next reload less likely.
 * shortcut: a weapon that spools up would start again, as `shots` counts it and the magazine's.
 */
const refilled = (
  cycle: Cycle,
  state: CycleState,
  { times, rounds, roller }: Coming & { readonly roller: Roller },
): CycleState => {
  const { magazine } = cycle;
  if (rounds !== undefined) {
    const shots = (times * rounds * magazine) / (cycle.rounds ?? magazine);
    const left = Math.min(state.left + shots, Math.ceil(magazine));
    return { ...state, left: left < EMPTY ? 0 : left, shots: Math.max(state.shots - shots, 0) };
  }
  if (times < 1) return { ...state, refillOdds: (state.refillOdds ?? 0) - Math.log(1 - times) };
  return { left: roller.count(magazine), fired: state.fired, shots: 0 };
};

/** The rounds a refill puts back: its own, or its share of the magazine. Absent: all of it. */
const roundsOf = ({ rounds, share }: CollectedRefill, { rounds: all, magazine }: Cycle) =>
  share === undefined ? rounds : share * (all ?? magazine);

type Meeting = {
  readonly refills: readonly CollectedRefill[];
  readonly met: Met;
  readonly at: number;
  readonly roller: Roller;
  /** How the gun fires now: none in an Incarnon form, whose gauge no refill fills (the pages). */
  readonly cycle: () => Cycle | undefined;
};

/**
 * The gun's magazine after the triggers of a moment, and each refill that came up (BIBLE §14): as
 * likely as its chance, each time its trigger is met. One during a reload changes nothing, as the
 * reload fills the magazine.
 */
export const refilledAfter = (
  state: CycleState,
  { refills, met, at, roller, cycle }: Meeting,
): { readonly cycle: CycleState; readonly refilled: readonly Refilled[] } => {
  const due = refills
    .map((refill) => ({
      refill,
      times: givingOf(met.get(refill.trigger) ?? 0, refill.chance, roller),
    }))
    .filter(({ times }) => times > 0);
  const firing = due.length === 0 || state.isReloading === true ? undefined : cycle();
  if (firing === undefined || !Number.isFinite(firing.magazine))
    return { cycle: state, refilled: [] };
  const coming = due.map(({ refill, times }) => {
    const rounds = roundsOf(refill, firing);
    return { at, source: refill.source, times, ...(rounds === undefined ? {} : { rounds }) };
  });
  const after = coming.reduce((now, each) => refilled(firing, now, { ...each, roller }), state);
  return { cycle: after, refilled: coming };
};
