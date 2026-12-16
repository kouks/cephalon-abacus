import type { Proc } from '@abacus/data/schema/status';

import type { AddedProcs, ProcContext } from './registry';

/** The chance at max rank, and the fire rate under which it is x2 (each mod's page). */
const CHANCE = 0.35;
const SLOW = 2.5;

/** Whether the hit has a proc of a status, at most one: how likely, in expected value. */
const oneOf = (procs: readonly Proc[], status: string) =>
  Math.min(procs.find((proc) => proc.status === status)?.count ?? 0, 1);

/**
 * Internal Bleeding, Hemorrhage and Magnetic Welt (ABA-505): an Impact proc has a 35% chance of
 * the status too, x2 where the modded fire rate is below 2.5, not at it, by the module's rank. A
 * hit makes one at most, however many Impact stacks it has, and none where it procs the status
 * itself (their pages); each pellet is a hit, so multishot makes more.
 * shortcut: in expected value the hit's Impact and its own status count as apart; exact in Monte Carlo.
 */
export const onImpact =
  (status: string) =>
  ({ fireRate, share }: ProcContext, procs: readonly Proc[]): readonly AddedProcs[] => {
    const chance = CHANCE * share * (fireRate < SLOW ? 2 : 1);
    const count = chance * oneOf(procs, 'knockback') * (1 - oneOf(procs, status));
    return count > 0 ? [{ among: [status], count }] : [];
  };

/**
 * Point Attraction (ABA-505): a weak point hit applies Void (its page), which deals nothing but is
 * a status type on the enemy.
 * shortcut: it lasts Void's own 3 s × status duration, not the mod's 2 s; a proc has no duration of its own.
 */
export const pointAttraction = ({ weakPoint }: ProcContext): readonly AddedProcs[] =>
  weakPoint ? [{ among: ['bullet-attractor'], count: 1 }] : [];
