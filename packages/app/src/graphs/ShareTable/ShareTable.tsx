import type { Role } from '@abacus/data/schema/enemy';

import { DamageText } from '@/damage/DamageText/DamageText';
import { RoleMark } from '@/target/RoleMark/RoleMark';
import { defined } from '@/ui/props';

import type { Share } from '../series';
import * as styles from './ShareTable.css';

type Row = ShareTableProps['rows'][number];

export type ShareTableProps = {
  /** What the table is, for screen readers, as the part it sits in titles it: "Damage by source". */
  readonly label: string;
  /** The rows' header, then each value's: "Source", "All runs", "Run 57". */
  readonly columns: readonly string[];
  /** What each row is, a swatch of its colour or an enemy's role where its name has no mark, and a value a column. */
  readonly rows: readonly {
    readonly id: string;
    readonly label: string;
    readonly color?: string;
    readonly role?: Role;
    readonly values: readonly string[];
  }[];
  /** Every row's all told, a value a column, under them. */
  readonly total?: readonly string[];
  /** Whether the last column is the run picked, beside all runs, and so dimmer. */
  readonly hasRun?: boolean;
  /** The parts of the whole as one bar under it, for the eye, as the table says as much. */
  readonly bar?: readonly Share[];
};

/** A row's name, after its swatch or role; a status's carries its mark. */
const Name = ({ label, color, role }: Pick<Row, 'label' | 'color' | 'role'>) => (
  <th scope="row" className={styles.name}>
    {color !== undefined && (
      <span className={styles.swatch} style={{ background: color }} aria-hidden />
    )}
    {role !== undefined && (
      <span className={styles.role}>
        <RoleMark role={role} />
      </span>
    )}
    <DamageText>{label}</DamageText>
  </th>
);

const Total = ({ columns, total }: Required<Pick<ShareTableProps, 'columns' | 'total'>>) => (
  <tfoot>
    <tr>
      <th scope="row" className={`${styles.name} ${styles.total}`}>
        Total
      </th>
      {total.map((value, index) => (
        <td key={columns[index + 1] ?? index} className={`${styles.value} ${styles.total}`}>
          {value}
        </td>
      ))}
    </tr>
  </tfoot>
);

/**
 * Parts of a whole as a table, a value a column, the run picked dimmer beside all runs, and a bar of
 * the shares under it. A status's name carries its mark, as DamageText does.
 */
export const ShareTable = ({ label, columns, rows, total, hasRun, bar = [] }: ShareTableProps) => (
  <div className={styles.root}>
    <table className={styles.table} aria-label={label} data-run={hasRun === true ? '' : undefined}>
      <thead>
        <tr>
          {columns.map((column) => (
            <th key={column} scope="col" className={styles.head}>
              {column}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map(({ id, label: name, color, role, values }) => (
          <tr key={id}>
            <Name label={name} {...defined({ color, role })} />
            {values.map((value, index) => (
              <td key={columns[index + 1] ?? index} className={styles.value}>
                {value}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
      {total !== undefined && <Total columns={columns} total={total} />}
    </table>
    {bar.length > 0 && (
      <div className={styles.bar} aria-hidden>
        {bar.map(({ id, value, color }) => (
          <span key={id} style={{ width: `${String(value * 100)}%`, background: color }} />
        ))}
      </div>
    )}
  </div>
);
