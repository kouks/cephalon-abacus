import { useId } from 'react';

import { DEFAULT_SHARE, isValenceElement, NO_ELEMENT } from '../valence';
import type { ValenceBonusProps } from './ValenceBonus';

/** The element picked, and its share where there is one: an emptied share goes back to 60%. */
export const useValenceBonus = ({ value, onChange }: ValenceBonusProps) => {
  const pct = value?.pct ?? DEFAULT_SHARE;
  return {
    labelId: useId(),
    element: {
      value: value?.element ?? NO_ELEMENT,
      onChange: (id: string) => {
        onChange(isValenceElement(id) ? { element: id, pct } : undefined);
      },
    },
    share:
      value === undefined
        ? undefined
        : {
            unit: 'percent' as const,
            value: pct,
            minValue: 0.25,
            maxValue: DEFAULT_SHARE,
            step: 0.01,
            onChange: (share: number) => {
              onChange({ ...value, pct: Number.isNaN(share) ? DEFAULT_SHARE : share });
            },
          },
  };
};
