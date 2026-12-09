import { formatUnit } from '@/format/units';

import type { ProgressProps } from './Progress';

/** "120 of 200": a count of runs, not a percentage, which says less. */
export const useProgress = ({ value, maxValue }: ProgressProps) => ({
  bar:
    value === undefined
      ? { isIndeterminate: true }
      : {
          value,
          maxValue,
          valueLabel: `${formatUnit(value, 'count')} of ${formatUnit(maxValue, 'count')}`,
        },
});
