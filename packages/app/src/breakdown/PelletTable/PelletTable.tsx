import { type AttackWords, capitalised } from '@/format/attackWords';
import { DamageText } from '@/damage/DamageText/DamageText';
import type { pelletsOf } from '@/sample/shot';

import { ShortNumber } from '@/graphs/ShortNumber/ShortNumber';
import * as styles from './PelletTable.css';

export type PelletTableProps = {
  /** What the table is, for screen readers: "Pellets of shot 12". */
  readonly label: string;
  /** The weapon's words: a melee weapon's columns are its hits (ABA-384). */
  readonly words: AttackWords;
  readonly pellets: ReturnType<typeof pelletsOf>;
};

type Pellets = PelletTableProps['pellets'];

/** Each pellet's hit, its damage over a bar as tall as its share of the shot's most. */
const Hits = ({ hits }: Pick<Pellets, 'hits'>) => (
  <tr>
    <th scope="row">Hit</th>
    {hits.map(({ value, fraction, color }, index) => (
      <td key={index} className={styles.hit}>
        <ShortNumber>{value}</ShortNumber>
        <span
          className={styles.column}
          style={{ height: `${String(fraction * 3)}rem`, background: color }}
          aria-hidden
        />
      </td>
    ))}
  </tr>
);

/** A row of words or numbers a pellet, its name marked where it is a damage type. */
const Row = ({ name, cells }: { readonly name: string; readonly cells: readonly string[] }) => (
  <tr>
    <th scope="row">
      <DamageText>{name}</DamageText>
    </th>
    {cells.map((cell, index) => (
      <td key={index}>
        <ShortNumber>{cell}</ShortNumber>
      </td>
    ))}
  </tr>
);

/** The statuses each pellet inflicted, each marked. */
const Inflicts = ({ inflicts }: Pick<Pellets, 'inflicts'>) => (
  <tr>
    <th scope="row">Inflicts</th>
    {inflicts.map((statuses, index) => (
      <td key={index}>
        {statuses.map((status) => (
          <span key={status} className={styles.status}>
            <DamageText>{status}</DamageText>
          </span>
        ))}
      </td>
    ))}
  </tr>
);

/** A shot's pellets as columns: each one's hit as a bar, its crit tier, its damage types, what it inflicted. */
export const PelletTable = ({ label, pellets, words }: PelletTableProps) => (
  // Many pellets scroll sideways, so the box is a stop by keyboard, its arrows scrolling it.
  <div className={styles.scroll} role="region" aria-label={label} tabIndex={0}>
    <table className={styles.table} aria-label={label}>
      <thead>
        <tr>
          <th scope="col">{capitalised(words.pellet)}</th>
          {pellets.numbers.map((number) => (
            <th key={number} scope="col">
              {number}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        <Hits hits={pellets.hits} />
        {pellets.tiers && (
          <tr>
            <th scope="row">Crit tier</th>
            {pellets.tiers.map(({ label: tier, color }, index) => (
              <td key={index} style={{ color }}>
                {tier}
              </td>
            ))}
          </tr>
        )}
        {pellets.types.map(({ id, label: type, values }) => (
          <Row key={id} name={type} cells={values} />
        ))}
        <Inflicts inflicts={pellets.inflicts} />
      </tbody>
    </table>
  </div>
);
