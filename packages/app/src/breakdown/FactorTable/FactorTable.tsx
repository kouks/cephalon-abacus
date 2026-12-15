import { DamageTypeIcon } from '@/damage/DamageTypeIcon/DamageTypeIcon';
import { ShortNumber } from '@/graphs/ShortNumber/ShortNumber';

import type { ChainRow } from '../chain';
import { FactorName } from '../FactorName/FactorName';
import * as styles from './FactorTable.css';

/** A damage type's column: its id, for its mark, and its name. */
type Column = { readonly id: string; readonly label: string };

/** A total under the chain: "One pellet", and each type's damage and all of it. */
type Total = { readonly label: string; readonly cells: readonly string[]; readonly all?: string };

export type FactorTableProps = {
  /** "One of the 3 white pellets on the body". */
  readonly title: string;
  readonly columns: readonly Column[];
  readonly rows: readonly ChainRow[];
  readonly totals: readonly Total[];
  /** The factors at 1x, by name. */
  readonly ones: readonly string[];
  /** A tick's are of its one type, so it has no All column. Absent: a pellet's. */
  readonly kind?: 'pellet' | 'hit' | 'tick';
  /** What a pellet is called: a melee weapon's "hit" (ABA-384). */
  readonly pellet?: string;
};

const WORDS = {
  pellet: {
    caption: 'The pellet’s factors, a column for each damage type',
    hint: 'Each factor, and under it the damage so far; a factor’s name says what made it',
  },
  hit: {
    caption: 'The extra hit’s factors, a column for each damage type',
    hint: 'Each factor, and under it the damage so far; a factor’s name says what made it',
  },
  tick: {
    caption: 'The tick’s factors',
    hint: 'Each factor, and under it the tick so far; a factor’s name says what made it',
  },
} as const;

type HasAll = { readonly hasAll: boolean };

const Head = ({ columns, hasAll }: Pick<FactorTableProps, 'columns'> & HasAll) => (
  <thead>
    <tr>
      <th scope="col">Factor</th>
      {columns.map(({ id, label }) => (
        <th key={id} scope="col">
          <DamageTypeIcon type={id} />
          {label}
        </th>
      ))}
      {hasAll && <th scope="col">All</th>}
    </tr>
  </thead>
);

const Row = ({ name, from, cells, all, hasAll }: ChainRow & HasAll) => (
  <tr>
    <th scope="row">
      <FactorName name={name} from={from} />
    </th>
    {cells.map(({ value, sofar }, index) => (
      <td key={index}>
        <span className={styles.value}>
          <ShortNumber>{value}</ShortNumber>
        </span>
        {sofar !== undefined && (
          <span className={styles.sofar}>
            <ShortNumber>{sofar}</ShortNumber>
          </span>
        )}
      </td>
    ))}
    {hasAll && (
      <td className={styles.plain}>
        <ShortNumber>{all ?? ''}</ShortNumber>
      </td>
    )}
  </tr>
);

const Totals = ({ totals, hasAll }: Pick<FactorTableProps, 'totals'> & HasAll) => (
  <tfoot>
    {totals.map(({ label, cells, all }) => (
      <tr key={label}>
        <th scope="row">{label}</th>
        {cells.map((cell, index) => (
          <td key={index}>
            <ShortNumber>{cell}</ShortNumber>
          </td>
        ))}
        {hasAll && (
          <td>
            <ShortNumber>{all ?? ''}</ShortNumber>
          </td>
        )}
      </tr>
    ))}
  </tfoot>
);

/**
 * A pellet's factors in order, a column for each damage type: what each multiplies it by, and under
 * it the damage so far, then all of it; its totals; and the factors at 1x, by name. A tick's the
 * same, in its one column.
 */
export const FactorTable = ({
  title,
  columns,
  rows,
  totals,
  ones,
  kind = 'pellet',
  pellet = 'pellet',
}: FactorTableProps) => {
  const hasAll = kind === 'pellet';
  return (
    <div className={styles.chain}>
      <div className={styles.heading}>
        <h3 className={styles.title}>{title}</h3>
        <p className={styles.hint}>{WORDS[kind].hint}</p>
      </div>
      {/* Many types scroll sideways, so the box is a stop by keyboard, its arrows scrolling it. */}
      <div className={styles.scroll} role="region" aria-label="Factors" tabIndex={0}>
        <table className={styles.table} aria-label={WORDS[kind].caption.replace('pellet', pellet)}>
          <Head columns={columns} hasAll={hasAll} />
          <tbody>
            {rows.map((row) => (
              <Row key={row.name} {...row} hasAll={hasAll} />
            ))}
          </tbody>
          <Totals totals={totals} hasAll={hasAll} />
        </table>
      </div>
      {ones.length > 0 && (
        <p className={styles.ones}>
          <span className={styles.onesLead}>{ones.length} more at 1x, changing nothing:</span>{' '}
          {ones.join(' · ')}
        </p>
      )}
    </div>
  );
};
