import { formatShort, formatSeconds, formatShare } from '@/format/numbers';
import type { RoleMarkProps } from '@/target/RoleMark/RoleMark';

import type { Share } from './series';

/** A column of a table of the fight: numbers sit right, and one column names each row. */
export type TableColumn = {
  readonly id: string;
  readonly label: string;
  readonly isNumeric?: boolean;
  readonly isRowHeader?: boolean;
};

/** A cell as shown, and what it sorts by: a number where it shows one. */
export type TableCell = {
  readonly text: string;
  readonly sortBy: number | string;
  /** The enemy of a group it names, marked by its role (ABA-601). */
  readonly foe?: RoleMarkProps;
  /** Parts of a whole as a bar, for the eye: the cells beside it say as much. */
  readonly bar?: readonly Share[];
};

export type TableRow = {
  readonly id: string;
  readonly cells: Readonly<Record<string, TableCell>>;
};

export type Sort = { readonly column: string; readonly direction: 'ascending' | 'descending' };

/** The rows by one column, numbers as numbers, ties kept in their order. */
export const sortRows = (rows: readonly TableRow[], { column, direction }: Sort) =>
  rows.toSorted((one, other) => {
    const a = one.cells[column]?.sortBy ?? '';
    const b = other.cells[column]?.sortBy ?? '';
    const order =
      typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b));
    return direction === 'ascending' ? order : -order;
  });

export const secondsCell = (t: number): TableCell => ({ text: formatSeconds(t), sortBy: t });
export const damageCell = (value: number): TableCell => ({
  text: formatShort(value),
  sortBy: value,
});
export const shareCell = (value: number): TableCell => ({
  text: formatShare(value),
  sortBy: value,
});
export const textCell = (text: string): TableCell => ({ text, sortBy: text });

/** "3 hits", "1 tick": how many, sorted as a number. */
export const countCell = (n: number, one: string, many: string): TableCell => ({
  text: `${String(n)} ${n === 1 ? one : many}`,
  sortBy: n,
});
