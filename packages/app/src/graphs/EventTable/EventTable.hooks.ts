import { useState } from 'react';

import { linesOf, toggled } from '../expandable';
import type { EventTableProps } from './EventTable';

type Row = EventTableProps['rows'][number];

const COLUMNS = ['Time', 'Event', 'What happened', 'Stacks after', 'Damage'];

/** The rows in order, a shot open to its pellets once pressed. */
export const useEventTable = ({ rows }: EventTableProps) => {
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(() => new Set());
  const toggle = (id: string) => setExpanded((was) => toggled(was, id));
  return { columns: COLUMNS, lines: linesOf<Row>(rows, { expanded, toggle }) };
};
