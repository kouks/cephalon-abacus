import { Cell, Column, Row, Table, TableBody, TableHeader } from 'react-aria-components';

import { DamageText } from '@/damage/DamageText/DamageText';

import type { TableColumn, TableRow } from '../table';
import { ShortNumber } from '../ShortNumber/ShortNumber';
import * as styles from './FightTable.css';
import { useFightTable } from './FightTable.hooks';

export type FightTableProps = {
  /** What the rows are: "Hits". */
  readonly label: string;
  readonly columns: readonly TableColumn[];
  readonly rows: readonly TableRow[];
  readonly selected?: string;
  /** Without it, no row can be picked. */
  readonly onSelect?: (id: string) => void;
};

/**
 * Rows of the fight, sorted by any column (its header pressed, or Enter on it) and one picked by
 * the arrow keys or a click: the hits, the sources, the buffs, the debuffs, the events.
 */
export const FightTable = (props: FightTableProps) => {
  const { table, columns, rows } = useFightTable(props);
  return (
    <div className={styles.scroll}>
      <Table className={styles.table} {...table}>
        <TableHeader>
          {columns.map(({ id, label, isRowHeader, className }) => (
            <Column key={id} id={id} isRowHeader={isRowHeader} allowsSorting className={className}>
              {({ sortDirection }) => (
                <span className={styles.heading}>
                  {label}
                  <span aria-hidden className={styles.arrow}>
                    {sortDirection === 'ascending'
                      ? '▲'
                      : sortDirection === 'descending'
                        ? '▼'
                        : ''}
                  </span>
                </span>
              )}
            </Column>
          ))}
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <Row key={row.id} id={row.id} className={styles.row}>
              {row.cells.map(({ id, text, className, isNumeric }) => (
                <Cell key={id} className={className}>
                  {isNumeric ? <ShortNumber>{text}</ShortNumber> : <DamageText>{text}</DamageText>}
                </Cell>
              ))}
            </Row>
          ))}
        </TableBody>
      </Table>
    </div>
  );
};
