import type { ReactNode } from 'react';

import type { Progenitor } from '@abacus/data/schema/progenitor';
import type { Weapon } from '@abacus/data/schema/weapon';
import type { AttackMetrics } from '@abacus/engine';

import { DamageText } from '@/damage/DamageText/DamageText';
import * as control from '@/ui/Control.css';
import { Select } from '@/ui/Select/Select';

import type { StatRow } from '../weaponText';
import * as styles from './WeaponCard.css';
import { useWeaponCard } from './WeaponCard.hooks';

export type WeaponCardProps = {
  readonly weapon: Weapon;
  /** The engine's numbers for each of its firing modes: `Result.byAttack`. */
  readonly attacks: readonly AttackMetrics[];
  readonly attackId: string;
  readonly onAttackChange: (attackId: string) => void;
  /** A Kuva, Tenet or Coda weapon's bonus element, the build's or its own: base damage of it. */
  readonly progenitor?: Progenitor;
  /** What goes under the firing mode: a Kuva, Tenet or Coda weapon's Valence bonus. */
  readonly children?: ReactNode;
};

/** A stat the build changes reads base → modded; one it doesn't, its value alone. */
const Value = ({ base, value, isChanged }: StatRow) =>
  isChanged ? (
    <>
      {base}
      <span aria-hidden="true"> → </span>
      <span className={control.hidden}>, modded </span>
      <strong className={styles.modded}>{value}</strong>
    </>
  ) : (
    value
  );

/**
 * A weapon's firing mode, and each of that mode's stats, base and with the build. Its name heads the
 * band it sits in.
 */
export const WeaponCard = (props: WeaponCardProps) => {
  const card = useWeaponCard(props);
  return (
    <div className={styles.body}>
      <Select
        label="Firing mode"
        options={card.modes}
        value={props.attackId}
        onChange={props.onAttackChange}
      />
      {props.children}
      <dl className={styles.stats}>
        {card.rows.map((row) => (
          <div key={row.label} className={row.isPart === true ? styles.part : styles.row}>
            <dt className={styles.label}>
              <DamageText>{row.label}</DamageText>
            </dt>
            <dd className={styles.value}>
              <Value {...row} />
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
};
