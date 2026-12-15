import type { MeleeContext } from '@/melee/meleeSetup';

import { library, weaponOf } from './library';

/**
 * A melee weapon's setting-up: its firing modes as `Result.byAttack` names them, and every stance,
 * on a build with no Tennokai mod.
 */
export const meleeContextOf = (weaponId: string): MeleeContext => {
  const weapon = weaponOf(weaponId);
  const linked = new Set(weapon.attacks.flatMap(({ linkedAttacks = [] }) => linkedAttacks));
  const modes = weapon.attacks
    .filter(({ id, inCombo }) => !linked.has(id) && inCombo !== true)
    .map(({ id, name }) => ({ attackId: id, name }));
  return { weapon, modes, stances: [...library.stances.values()], hasTennokai: false };
};
