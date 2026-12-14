import type { AttackMetrics } from '@abacus/engine';

import type { Option } from '@/ui/options';

import { withBonusDamage } from '../valence';
import { type StatRow, statRowsOf, typeRowsOf } from '../weaponText';
import type { WeaponCardProps } from './WeaponCard';

/** The damage, then what it is made of, then the rest. */
const withTypes = ([damage, ...rest]: readonly StatRow[], types: readonly StatRow[]) =>
  damage === undefined ? rest : [damage, ...types, ...rest];

/** A firing mode's stats, its damage by type under its damage. */
const sectionOf = ({ weapon, progenitor }: WeaponCardProps, attack: AttackMetrics) => {
  const own = weapon.attacks.find(({ id }) => id === attack.attackId)?.damage ?? {};
  const damage = withBonusDamage(own, progenitor);
  return {
    id: attack.attackId,
    name: attack.name,
    rows: withTypes(statRowsOf(attack, weapon.melee !== undefined), typeRowsOf(attack, damage)),
  };
};

/** Its firing modes as options, and each mode's stats, the chosen mode's first (ABA-399). */
export const useWeaponCard = (props: WeaponCardProps) => {
  const { attacks, attackId } = props;
  const chosen = attacks.find((entry) => entry.attackId === attackId) ?? attacks[0];
  const ordered = chosen === undefined ? [] : [chosen, ...attacks.filter((one) => one !== chosen)];
  return {
    modes: attacks.map(({ attackId: id, name }): Option => ({ id, label: name })),
    sections: ordered.map((attack) => sectionOf(props, attack)),
  };
};
