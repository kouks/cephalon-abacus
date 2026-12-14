import type { ReactNode } from 'react';

import type { Progenitor } from '@abacus/data/schema/progenitor';
import type { Weapon } from '@abacus/data/schema/weapon';
import type { AttackMetrics } from '@abacus/engine';

import { DamageText } from '@/damage/DamageText/DamageText';
import { subhead } from '@/ui/Band.css';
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
  /** What stands in for the Firing mode Select: a melee weapon's Melee button (ABA-383). */
  readonly picker?: ReactNode;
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

const Stats = ({ rows }: { readonly rows: readonly StatRow[] }) => (
  <dl className={styles.stats}>
    {rows.map((row) => (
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
);

/**
 * A weapon's firing mode, and each of its modes' stats, base and with the build: one mode's alone,
 * or each under its name, the chosen first, in a box capped in height that scrolls (ABA-399). Its
 * name heads the band it sits in.
 */
export const WeaponCard = (props: WeaponCardProps) => {
  const card = useWeaponCard(props);
  return (
    <div className={styles.body}>
      {props.picker ?? (
        <Select
          label="Firing mode"
          options={card.modes}
          value={props.attackId}
          onChange={props.onAttackChange}
        />
      )}
      {props.children}
      {card.sections.length > 1 ? (
        // The box scrolls by keyboard too, so it is a stop of its own, as the dealt table's is.
        <div className={styles.scroll} role="region" aria-label="Firing modes’ stats" tabIndex={0}>
          {card.sections.map(({ id, name, rows }) => (
            <div key={id} className={styles.mode}>
              <h3 className={subhead}>{name}</h3>
              <Stats rows={rows} />
            </div>
          ))}
        </div>
      ) : (
        card.sections.map(({ id, rows }) => <Stats key={id} rows={rows} />)
      )}
    </div>
  );
};
