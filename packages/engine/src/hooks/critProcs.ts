import type { AddedProcs, LaterContext } from './registry';

/** The chance at max rank (its page). */
const CHANCE = 0.3;

/**
 * Hunter Munitions (ABA-512): a crit of any tier has a 30% chance of a Slash proc, by the module's
 * rank, whatever the status chance, beside the hit's own Slash procs but one with Internal
 * Bleeding's or Hemorrhage's: with Internal Bleeding at most one Slash comes of both (its page:
 * 79% on a crit with Impact below 2.5 fire rate). Its Slash carries the crit's multiplier.
 */
export const hunterMunitions = ({ share, added }: LaterContext): readonly AddedProcs[] => {
  const count = CHANCE * share * (1 - Math.min(added.get('bleed') ?? 0, 1));
  return count > 0 ? [{ among: ['bleed'], count }] : [];
};
