import { useState } from 'react';

import { theme } from '@/theme/Theme.css';

import type { DealtTableProps } from './DealtTable';

type Row = DealtTableProps['rows'][number];

type Line = {
  readonly row: Row;
  readonly depth: number;
  readonly isExpanded: boolean;
  /** Opens or shuts a row that has parts. */
  readonly handleToggle?: () => void;
};

const KEYS = ['hits', 'average', 'most', 'crit', 'uptime', 'dps'] as const;
const COLUMNS = ['Amount', 'Hits', 'Average hit', 'Most', 'Crit', 'Uptime', 'DPS'];

/** Rows open or shut, each open one's parts under it. */
export const useDealtTable = ({ rows, defaultExpanded = [] }: DealtTableProps) => {
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(() => new Set(defaultExpanded));
  const toggle = (id: string) => {
    setExpanded((was) => {
      const next = new Set(was);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  };
  const linesOf = (row: Row, depth: number): readonly Line[] => {
    const isExpanded = expanded.has(row.id);
    if (row.children === undefined || row.children.length === 0) {
      return [{ row, depth, isExpanded }];
    }
    const parts = isExpanded ? row.children.flatMap((child) => linesOf(child, depth + 1)) : [];
    const handleToggle = () => {
      toggle(row.id);
    };
    return [{ row, depth, isExpanded, handleToggle }, ...parts];
  };
  return {
    columns: COLUMNS,
    keys: KEYS,
    lines: rows.flatMap((row) => linesOf(row, 0)),
    totalColor: theme.color.text.muted,
  };
};
