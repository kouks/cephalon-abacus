import { useState } from 'react';
import type { Selection, SortDescriptor } from 'react-aria-components';

import { type Sort, sortRows } from '../table';
import type { FightTableProps } from './FightTable';
import * as styles from './FightTable.css';

/** The rows in the order picked, first column first, and the one picked. */
export const useFightTable = (props: FightTableProps) => {
  const { label, columns, rows, selected, onSelect, hasEveryRow = false } = props;
  const [sort, setSort] = useState<Sort>({ column: columns[0]?.id ?? '', direction: 'ascending' });
  const classOf = (isNumeric = false) => (isNumeric ? styles.number : styles.cell);
  return {
    scroll: hasEveryRow ? styles.wide : styles.scroll,
    table: {
      'aria-label': label,
      selectionMode: onSelect === undefined ? ('none' as const) : ('single' as const),
      selectionBehavior: 'replace' as const,
      selectedKeys: selected === undefined ? [] : [selected],
      onSelectionChange: (keys: Selection) => {
        if (keys === 'all') return;
        for (const key of keys) onSelect?.(String(key));
      },
      sortDescriptor: sort,
      onSortChange: ({ column, direction }: SortDescriptor) => {
        setSort({ column: String(column), direction });
      },
    },
    columns: columns.map(({ id, label: name, isNumeric, isRowHeader = false }) => ({
      id,
      label: name,
      isRowHeader,
      className: `${styles.column} ${classOf(isNumeric)}`,
    })),
    rows: sortRows(rows, sort).map(({ id, cells }) => ({
      id,
      cells: columns.map((column) => ({
        text: '',
        ...cells[column.id],
        id: column.id,
        className: classOf(column.isNumeric),
        isNumeric: column.isNumeric === true,
      })),
    })),
  };
};
