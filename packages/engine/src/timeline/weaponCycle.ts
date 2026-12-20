import { assertNever } from '@abacus/data/assert';

import type { Roller } from '@/resolve/roller';

import type { Cycle } from './cycle';
import type { TimelineEvent } from './events';

/**
 * Where a firing mode is in its cycle: the shots left in the magazine, those of the burst fired, and
 * those since the reload, which a weapon that spools up counts.
 */
export type CycleState = {
  readonly left: number;
  readonly fired: number;
  readonly shots: number;
  /**
   * How many refills are expected to have come since the last reload, where each only might have
   * (ABA-559): e to the minus this is how likely none did. Absent: none could.
   */
  readonly refillOdds?: number;
  /** Between a reload's start and its end. */
  readonly isReloading?: true;
};

type Next = { readonly state: CycleState; readonly next: readonly TimelineEvent[] };

type Fire = Extract<TimelineEvent, { kind: 'fire' }>;

/** What a shot spends of the magazine, in the settled shots it holds: less while a Kohm spools. */
const costOf = ({ ammoAt }: Cycle, shot: number) => ammoAt?.(shot) ?? 1;

/**
 * The next shot, after its charge. The last of a magazine can be a share of one in expected value,
 * and it takes that share of the time (BIBLE §9).
 */
const shotFrom = (
  cycle: Cycle,
  from: number,
  { left, shots }: Pick<CycleState, 'left' | 'shots'>,
): Fire => {
  const weight = Math.min(left / costOf(cycle, shots), 1);
  return { kind: 'fire', at: from + weight * cycle.charge, weight };
};

/** A full magazine at a time: as many shots as it holds, a chance of one more for a share of one. */
export const loaded = (cycle: Cycle, at: number, roller: Roller): Next => {
  const left = roller.count(cycle.magazine);
  return { state: { left, fired: 0, shots: 0 }, next: [shotFrom(cycle, at, { left, shots: 0 })] };
};

/**
 * The share of the fire rate after a magazine's shots so far: a weapon that spools up starts at its
 * start rate, and each shot adds its share, up to all of it, from each reload (BIBLE §9, T-59).
 */
const spoolShare = ({ spool }: Cycle, shots: number) =>
  spool === undefined ? 1 : Math.min(spool.startRate + spool.perShot * shots, 1);

const afterShot = (cycle: Cycle, { at, weight }: Fire, state: CycleState): Next => {
  const left = state.left - weight * costOf(cycle, state.shots);
  const fired = state.fired + 1;
  const shots = state.shots + weight;
  const inBurst = fired < cycle.burst.count;
  const delay = cycle.delay / spoolShare(cycle, state.shots + 1);
  const wait = weight * (inBurst ? cycle.burst.delay : delay);
  if (left <= 0) {
    const reloadAt = at + (cycle.hidesDelay ? 0 : wait);
    const next = { kind: 'reloadStart', at: reloadAt } as const;
    return { state: { ...state, left: 0, fired: 0, shots: 0 }, next: [next] };
  }
  return {
    state: { ...state, left, fired: inBurst ? fired : 0, shots },
    next: [shotFrom(cycle, at + wait, { left, shots })],
  };
};

/**
 * When a magazine's first shot lets the weapon go (ABA-643): after its charge and the wait for the
 * next shot, or the reload, where the magazine holds that one shot.
 */
export const firstShotEnds = (cycle: Cycle): number => {
  const state = { left: cycle.magazine, fired: 0, shots: 0 };
  const shot = shotFrom(cycle, 0, state);
  const [next] = afterShot(cycle, shot, state).next;
  if (next?.kind === 'fire') return next.at - next.weight * cycle.charge;
  return (next?.at ?? shot.at) + cycle.reload;
};

/**
 * The rounds left, as the magazine's counter shows them (ABA-549): the share of its shots left, of
 * its rounds, so a shot that costs more rounds takes more, and ammo efficiency less. None where the
 * weapon has no magazine, or its shots cost nothing.
 */
export const roundsLeft = ({ rounds, magazine }: Cycle, { left }: CycleState) =>
  rounds === undefined || !Number.isFinite(magazine)
    ? undefined
    : Math.min(rounds, (rounds * left) / magazine);

/** Whether a reload that is due isn't needed, as a refill came after the shot that emptied it. */
export const isRefilled = ({ left }: CycleState) => left > 0;

/**
 * How much of a reload there is, in expected value: how likely a magazine's end is to need one, as
 * refills put it off (ABA-559). Where they come at random, n a magazine, a gun fires e^n − 1 over n
 * magazines between reloads.
 */
const reloadShare = ({ refillOdds = 0 }: CycleState) =>
  refillOdds === 0 ? 1 : refillOdds / Math.expm1(refillOdds);

/** A reload, or where the magazine was refilled in time, the next shot in its place. */
const reloadOr = (cycle: Cycle, { at }: CycleEvent, state: CycleState): Next => {
  if (isRefilled(state)) {
    return { state, next: [shotFrom(cycle, at + (cycle.hidesDelay ? cycle.delay : 0), state)] };
  }
  const share = reloadShare(state);
  const end = { kind: 'reloadEnd', at: at + share * cycle.reload } as const;
  return {
    state: { ...state, isReloading: true },
    next: [share === 1 ? end : { ...end, share }],
  };
};

/** The events of the weapon cycle. */
export type CycleEvent = Extract<TimelineEvent, { kind: 'fire' | 'reloadStart' | 'reloadEnd' }>;

/** What the cycle does next, after one of its events (BIBLE §9). */
export const advance = (
  cycle: Cycle,
  { state, event }: { readonly state: CycleState; readonly event: CycleEvent },
  roller: Roller,
): Next => {
  switch (event.kind) {
    case 'fire':
      return afterShot(cycle, event, state);
    case 'reloadStart':
      return reloadOr(cycle, event, state);
    case 'reloadEnd':
      return loaded(cycle, event.at, roller);
    default:
      return assertNever(event);
  }
};
