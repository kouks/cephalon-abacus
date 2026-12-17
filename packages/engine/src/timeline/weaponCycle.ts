import { assertNever } from '@abacus/data/assert';

import type { Roller } from '@/resolve/roller';

import type { Cycle } from './cycle';
import type { TimelineEvent } from './events';

/**
 * Where a firing mode is in its cycle: the shots left in the magazine, those of the burst fired, and
 * those since the reload, which a weapon that spools up counts.
 */
export type CycleState = { readonly left: number; readonly fired: number; readonly shots: number };

type Next = { readonly state: CycleState; readonly next: readonly TimelineEvent[] };

type Fire = Extract<TimelineEvent, { kind: 'fire' }>;

/** What a shot spends of the magazine, in the settled shots it holds: less while a Kohm spools. */
const costOf = ({ ammoAt }: Cycle, shot: number) => ammoAt?.(shot) ?? 1;

/**
 * The next shot, after its charge. The last of a magazine can be a share of one in expected value,
 * and it takes that share of the time (BIBLE §9).
 */
const shotFrom = (cycle: Cycle, from: number, { left, shots }: Omit<CycleState, 'fired'>): Fire => {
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
  const inBurst = fired < cycle.burst.count;
  const delay = cycle.delay / spoolShare(cycle, state.shots + 1);
  const wait = weight * (inBurst ? cycle.burst.delay : delay);
  if (left <= 0) {
    const reloadAt = at + (cycle.hidesDelay ? 0 : wait);
    const next = { kind: 'reloadStart', at: reloadAt } as const;
    return { state: { left: 0, fired: 0, shots: 0 }, next: [next] };
  }
  return {
    state: { left, fired: inBurst ? fired : 0, shots: state.shots + 1 },
    next: [shotFrom(cycle, at + wait, { left, shots: state.shots + 1 })],
  };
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
      return { state, next: [{ kind: 'reloadEnd', at: event.at + cycle.reload }] };
    case 'reloadEnd':
      return loaded(cycle, event.at, roller);
    default:
      return assertNever(event);
  }
};
