import { useState } from 'react';

import { theme } from '@/theme/Theme.css';

import { linesOf, toggled } from '../expandable';
import type { DealtTableProps } from './DealtTable';

type Row = DealtTableProps['rows'][number];

const KEYS = ['hits', 'average', 'most', 'crit', 'uptime', 'dps'] as const;
const COLUMNS = ['Amount', 'Hits', 'Average hit', 'Most', 'Crit', 'Uptime', 'DPS'];

/** Rows open or shut, each open one's parts under it. */
export const useDealtTable = ({ rows, defaultExpanded = [] }: DealtTableProps) => {
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(() => new Set(defaultExpanded));
  const toggle = (id: string) => setExpanded((was) => toggled(was, id));
  return {
    columns: COLUMNS,
    keys: KEYS,
    lines: linesOf<Row>(rows, { expanded, toggle }),
    totalColor: theme.color.text.muted,
  };
};
