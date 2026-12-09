import { useId } from 'react';

import { moveBetweenColumns } from '../stepKeys';
import type { StepColumnsProps } from './StepColumns';

/** The columns open so far, up to the first with no pick, and those picked, for the summary. */
export const useStepColumns = ({ columns }: StepColumnsProps) => {
  const prefix = useId();
  const firstOpen = columns.findIndex(({ pick }) => pick === undefined);
  return {
    open: firstOpen === -1 ? columns : columns.slice(0, firstOpen + 1),
    picks: columns.flatMap((column) =>
      column.pick === undefined ? [] : [{ id: column.id, pick: column.pick }],
    ),
    idOf: (id: string) => `${prefix}-${id}`,
    handleKeyDown: moveBetweenColumns,
  };
};
