import { assignInlineVars } from '@vanilla-extract/dynamic';
import { useId } from 'react';

import type { StepColumnsProps } from './StepColumns';
import { middle } from './StepColumns.css';

/**
 * Each step's number and title's id, and whether it is open: up to the first with no pick. The
 * columns after the first share the width between the first and the aside.
 */
export const useStepColumns = ({ columns, aside }: StepColumnsProps) => {
  const prefix = useId();
  const unpicked = columns.findIndex(({ pick }) => pick === undefined);
  return {
    steps: columns.map((column, index) => ({
      ...column,
      number: index + 1,
      titleId: `${prefix}-${column.id}`,
      isOpen: unpicked === -1 || index <= unpicked,
      hasNext: true,
    })),
    aside: {
      title: aside.title,
      number: columns.length + 1,
      titleId: `${prefix}-aside`,
      isOpen: aside.content !== undefined,
      hasNext: false,
    },
    style: assignInlineVars({ [middle]: String(Math.max(1, columns.length - 1)) }),
  };
};
