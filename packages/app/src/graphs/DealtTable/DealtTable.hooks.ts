import { useState } from 'react';

import { theme } from '@/theme/Theme.css';

import { linesOf, toggled } from '../expandable';
import type { DealtTableProps } from './DealtTable';

type Row = DealtTableProps['rows'][number];
type Column = NonNullable<DealtTableProps['columns']>[number];

const KEYS = ['hits', 'average', 'most', 'crit', 'uptime', 'dps'] as const;

const HEADS: Readonly<Record<Column, string>> = {
  hits: 'Hits',
  average: 'Average hit',
  most: 'Most',
  crit: 'Crit',
  uptime: 'Uptime',
  enemies: 'Enemies',
  dps: 'DPS',
};

/** Rows open or shut, each open one's parts under it. */
export const useDealtTable = ({
  rows,
  columns: keys = KEYS,
  defaultExpanded = [],
}: DealtTableProps) => {
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(() => new Set(defaultExpanded));
  const toggle = (id: string) => setExpanded((was) => toggled(was, id));
  return {
    columns: ['Amount', ...keys.map((key) => HEADS[key])],
    keys,
    lines: linesOf<Row>(rows, { expanded, toggle }),
    totalColor: theme.color.text.muted,
  };
};
