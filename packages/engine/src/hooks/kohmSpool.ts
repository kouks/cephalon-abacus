import type { Attack } from '@abacus/data/schema/attack';

import type { AttackContext } from './registry';

/**
 * The Kohm's spool (the wiki's Kohm and Kuva Kohm pages): its first shot since the reload fires one
 * pellet, and each after it one more, up to the attack's own. The shot's status chance is split
 * over the pellets it fires, so each has the attack's × its pellets ÷ those fired.
 */
// shortcut: every shot spends the settled 4 rounds, as the pages give no schedule; set one once T-89 reads the counter.
export const kohmSpool = ({ shot }: AttackContext, attack: Attack): Attack => {
  if (shot === undefined || shot + 1 >= attack.multishot) return attack;
  const pellets = shot + 1;
  const statusChance = (attack.statusChance * attack.multishot) / pellets;
  return { ...attack, multishot: pellets, statusChance };
};
