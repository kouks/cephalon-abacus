import type { Option } from '@/ui/options';

import { withBonusDamage } from '../valence';
import { type StatRow, statRowsOf, typeRowsOf } from '../weaponText';
import type { WeaponCardProps } from './WeaponCard';

/** The damage, then what it is made of, then the rest. */
const withTypes = ([damage, ...rest]: readonly StatRow[], types: readonly StatRow[]) =>
  damage === undefined ? rest : [damage, ...types, ...rest];

/** Its firing modes as options, and the chosen mode's stats, its damage by type under its damage. */
export const useWeaponCard = ({ weapon, attacks, attackId, progenitor }: WeaponCardProps) => {
  const attack = attacks.find((entry) => entry.attackId === attackId) ?? attacks[0];
  const own = weapon.attacks.find(({ id }) => id === attack?.attackId)?.damage ?? {};
  const damage = withBonusDamage(own, progenitor);
  return {
    modes: attacks.map(({ attackId: id, name }): Option => ({ id, label: name })),
    rows: attack === undefined ? [] : withTypes(statRowsOf(attack), typeRowsOf(attack, damage)),
  };
};
