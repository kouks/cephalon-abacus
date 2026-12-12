import type { Proc } from '@abacus/data/schema/status';

import type { AddedProcs, ProcContext } from './registry';

/** Its chance on a status, at max rank (the wiki's Secondary Encumber page). */
const CHANCE = 0.24;

/** The statuses it picks among, each as likely: those of every damage type but Void and Tau. */
const AMONG = [
  'knockback',
  'weakened',
  'bleed',
  'ignite',
  'freeze',
  'tesla-chain',
  'poison',
  'detonate',
  'corrosion',
  'gas-cloud',
  'disrupt',
  'confusion',
  'virus',
];

/**
 * Secondary Encumber at max rank (BIBLE §13, ABA-306): a status a hit inflicts has a 24% chance of
 * one more, at random among 13, and a shot makes at most one (its page), as likely as 1 − (1 − 24% ×
 * a pellet's chance of a status)^pellets, a pellet's share of that each.
 * shortcut: in Monte Carlo two pellets of a shot can each make one; the expected value is exact.
 */
export const encumber = (
  { pellets }: ProcContext,
  procs: readonly Proc[],
): readonly AddedProcs[] => {
  const procced = Math.min(
    procs.reduce((sum, { count }) => sum + count, 0),
    1,
  );
  const shot = Math.max(pellets, 1);
  const count = (1 - (1 - CHANCE * procced) ** shot) / shot;
  return count > 0 ? [{ among: AMONG, count }] : [];
};
