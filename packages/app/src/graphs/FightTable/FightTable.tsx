import { Cell, Column, Row, Table, TableBody, TableHeader } from 'react-aria-components';

import { DamageText } from '@/damage/DamageText/DamageText';
import { FoeName } from '@/target/FoeName/FoeName';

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
  /** Every row in view, however many: the table doesn't scroll inside its panel. */
  readonly hasEveryRow?: boolean;
};

type CellProps = ReturnType<typeof useFightTable>['rows'][number]['cells'][number];

/** A number, an enemy with its role's mark, a bar of parts, or words with their marks. */
const Content = ({ text, isNumeric, foe, bar }: Omit<CellProps, 'id' | 'className'>) => {
  if (bar !== undefined)
    return (
      <span className={styles.bar} aria-hidden>
        {bar.map(({ id, value, color }) => (
          <span key={id} style={{ width: `${String(value * 100)}%`, background: color }} />
        ))}
      </span>
    );
  if (foe !== undefined) return <FoeName {...foe} name={text} />;
  return isNumeric ? <ShortNumber>{text}</ShortNumber> : <DamageText>{text}</DamageText>;
};

/**
 * Rows of the fight, sorted by any column (its header pressed, or Enter on it) and one picked by
 * the arrow keys or a click: the hits, the sources, the buffs, the debuffs, the events.
 */
export const FightTable = (props: FightTableProps) => {
  const { scroll, table, columns, rows } = useFightTable(props);
  return (
    <div className={scroll}>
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
              {row.cells.map(({ id, className, ...cell }) => (
                <Cell key={id} className={className}>
                  <Content {...cell} />
                </Cell>
              ))}
            </Row>
          ))}
        </TableBody>
      </Table>
    </div>
  );
};
