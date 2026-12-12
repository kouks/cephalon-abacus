import type { ChainRow } from '../chain';
import { FactorName } from '../FactorName/FactorName';
import * as styles from './FactorTable.css';

/** A damage type's column: its name, and its colour. */
type Column = { readonly id: string; readonly label: string; readonly color?: string };

/** A total under the chain: "One pellet", and each type's damage and all of it. */
type Total = { readonly label: string; readonly cells: readonly string[]; readonly all: string };

export type FactorTableProps = {
  /** "One of the 3 white pellets on the body". */
  readonly title: string;
  readonly columns: readonly Column[];
  readonly rows: readonly ChainRow[];
  readonly totals: readonly Total[];
  /** The factors at 1x, by name. */
  readonly ones: readonly string[];
};

const Head = ({ columns }: Pick<FactorTableProps, 'columns'>) => (
  <thead>
    <tr>
      <th scope="col">Factor</th>
      {columns.map(({ id, label, color }) => (
        <th key={id} scope="col">
          {color !== undefined && (
            <span className={styles.swatch} style={{ background: color }} aria-hidden />
          )}
          {label}
        </th>
      ))}
      <th scope="col">All</th>
    </tr>
  </thead>
);

const Row = ({ name, from, cells, all }: ChainRow) => (
  <tr>
    <th scope="row">
      <FactorName name={name} from={from} />
    </th>
    {cells.map(({ value, sofar }, index) => (
      <td key={index}>
        <span className={styles.value}>{value}</span>
        {sofar !== undefined && <span className={styles.sofar}>{sofar}</span>}
      </td>
    ))}
    <td className={styles.plain}>{all}</td>
  </tr>
);

const Totals = ({ totals }: Pick<FactorTableProps, 'totals'>) => (
  <tfoot>
    {totals.map(({ label, cells, all }) => (
      <tr key={label}>
        <th scope="row">{label}</th>
        {cells.map((cell, index) => (
          <td key={index}>{cell}</td>
        ))}
        <td>{all}</td>
      </tr>
    ))}
  </tfoot>
);

/**
 * A pellet's factors in order, a column for each damage type: what each multiplies it by, and under
 * it the damage so far, then all of it; its totals; and the factors at 1x, by name.
 */
export const FactorTable = ({ title, columns, rows, totals, ones }: FactorTableProps) => (
  <div className={styles.chain}>
    <div className={styles.heading}>
      <h3 className={styles.title}>{title}</h3>
      <p className={styles.hint}>
        Each factor, and under it the damage so far; a factor’s name says what made it
      </p>
    </div>
    {/* Many types scroll sideways, so the box is a stop by keyboard, its arrows scrolling it. */}
    <div className={styles.scroll} role="region" aria-label="Factors" tabIndex={0}>
      <table
        className={styles.table}
        aria-label="The pellet’s factors, a column for each damage type"
      >
        <Head columns={columns} />
        <tbody>
          {rows.map((row) => (
            <Row key={row.name} {...row} />
          ))}
        </tbody>
        <Totals totals={totals} />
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
