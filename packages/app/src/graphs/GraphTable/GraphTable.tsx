import { Disclosure } from '@/ui/Disclosure/Disclosure';

import * as styles from './GraphTable.css';

export type GraphTableProps = {
  /** What the graph shows: "Damage". */
  readonly caption: string;
  readonly columns: readonly string[];
  /** Each row's cells, formatted already. */
  readonly rows: readonly (readonly string[])[];
};

/** A graph's numbers as a table, kept folded under it: its text alternative. */
export const GraphTable = ({ caption, columns, rows }: GraphTableProps) => (
  <Disclosure title={`${caption} as a table`}>
    <div className={styles.scroll}>
      <table className={styles.table}>
        <caption className={styles.caption}>{caption}</caption>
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
          {rows.map((row, index) => (
            <tr key={String(index)}>
              {row.map((cell, column) => (
                <td key={columns[column] ?? String(column)} className={styles.cell}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </Disclosure>
);
