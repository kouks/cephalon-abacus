import type { Option } from '@/ui/options';

import { kindOf, statRowsOf } from '../weaponText';
import type { WeaponCardProps } from './WeaponCard';

/** Its kind, its firing modes as options, and the chosen mode's stats. */
export const useWeaponCard = ({ weapon, attacks, attackId }: WeaponCardProps) => {
  const attack = attacks.find((entry) => entry.attackId === attackId) ?? attacks[0];
  return {
    kind: kindOf(weapon, attackId),
    modes: attacks.map(({ attackId: id, name }): Option => ({ id, label: name })),
    rows: attack === undefined ? [] : statRowsOf(attack),
  };
};
