import { DamageText } from '@/damage/DamageText/DamageText';
import { Disclosure } from '@/ui/Disclosure/Disclosure';

import * as styles from './GraphTable.css';

export type GraphTableProps = {
  /** What the graph shows: "Damage". */
  readonly caption: string;
  readonly columns: readonly string[];
  /** Each row's cells, formatted already. */
  readonly rows: readonly (readonly string[])[];
  /** Folded under a graph, its text alternative; open where it is the content. */
  readonly isFolded?: boolean;
};

/** A graph's numbers as a table, kept folded under it: its text alternative. Or a small table, open. */
export const GraphTable = ({ caption, columns, rows, isFolded = true }: GraphTableProps) => {
  const table = (
    <div className={isFolded ? styles.scroll : undefined}>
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
                  <DamageText>{cell}</DamageText>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
  return isFolded ? <Disclosure title={`${caption} as a table`}>{table}</Disclosure> : table;
};
