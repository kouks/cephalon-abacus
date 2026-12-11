import type { GroupTableProps } from './GroupTable';

/** "18 enemies spread out · 3 Eximus", and the total. */
export const useGroupTable = ({ rows }: GroupTableProps) => {
  const total = rows.reduce((sum, { count }) => sum + count, 0);
  const eximus = rows.reduce((sum, { kind, count }) => sum + (kind === 'Eximus' ? count : 0), 0);
  return { total, makeUp: `${String(total)} enemies spread out · ${String(eximus)} Eximus` };
};
