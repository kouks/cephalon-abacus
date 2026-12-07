import type { Attack } from '@abacus/data/schema/attack';

import type { AttackContext } from './registry';

/**
 * The Kohm's spool (the wiki's Kohm and Kuva Kohm pages): its first shot since the reload fires one
 * pellet, and each after it one more, up to the attack's own. The shot's status chance is split
 * over the pellets it fires, so each has the attack's × its pellets ÷ those fired. It costs its
 * share of the settled shot's rounds, rounded, and at least 1: T-89 read 1, 1, 1, 1, 2, 2, 2, 3, 3,
 * 3 and then 4 a shot from 245.
 */
export const kohmSpool = ({ shot }: AttackContext, attack: Attack): Attack => {
  if (shot === undefined || shot + 1 >= attack.multishot) return attack;
  const pellets = shot + 1;
  const share = pellets / attack.multishot;
  const statusChance = attack.statusChance / share;
  const ammoCost = Math.max(1, Math.round(attack.ammoCost * share));
  return { ...attack, multishot: pellets, statusChance, ammoCost };
};
