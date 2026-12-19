import type { SpreadContext, SpreadHit } from './registry';

/** Radiation's status, the stacks of it the enemy hit must have, and what the others take. */
const [RADIATION, STACKS, SHARE, REACH] = ['confusion', 10, 1.8, 7] as const;

/**
 * Secondary Irradiate at max rank (BIBLE §14, §18, ABA-574): a hit on an enemy with 10 Radiation
 * stacks deals 180% of itself to the other enemies within 7 m (the wiki's page), each a hit of its
 * own, with its own crit roll.
 */
export const irradiate = ({ stacks, share }: SpreadContext): SpreadHit | undefined => {
  // shortcut: in expected value, 10 stacks are there as often as the stacks pass 9; exact when drawn.
  const likely = Math.min(Math.max((stacks.get(RADIATION) ?? 0) - (STACKS - 1), 0), 1);
  return likely === 0 ? undefined : { share: SHARE * share, reach: REACH, likely };
};
