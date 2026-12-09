import type { Metric } from '../results';
import * as styles from './ComparisonTable.css';
import { useComparisonTable } from './ComparisonTable.hooks';

export type ComparisonTableProps = {
  /** Each build's headline, in the same order of metrics: "A", "B". */
  readonly builds: readonly {
    readonly id: string;
    /** Its column's heading: "A · Felarx". */
    readonly label: string;
    /** What a change names it by: "A". */
    readonly short: string;
    readonly metrics: readonly Metric[];
  }[];
  /** The build the others are measured against. */
  readonly baseline: string;
};

/** The builds side by side, a column each, every number of the others against the baseline's. */
export const ComparisonTable = (props: ComparisonTableProps) => {
  const { columns, rows } = useComparisonTable(props);
  return (
    <table className={styles.table}>
      <caption className={styles.caption}>Builds compared</caption>
      <thead>
        <tr>
          <td className={styles.corner} />
          {columns.map(({ id, label }) => (
            <th key={id} scope="col" className={styles.head}>
              {label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map(({ label, cells }) => (
          <tr key={label}>
            <th scope="row" className={styles.metric}>
              {label}
            </th>
            {cells.map(({ id, value, change }) => (
              <td key={id} className={styles.cell}>
                {value}
                {change !== undefined && (
                  <span className={styles.change[change.direction]}>{change.text}</span>
                )}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
};
