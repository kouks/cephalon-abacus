import { useState } from 'react';

import { factorTableOf, groupsOf } from '../pellets';
import type { ShotBreakdownProps } from './ShotBreakdown';

/** The pellets that landed alike, as cards, and the factors of the group picked, the first to start. */
export const useShotBreakdown = ({
  pellets,
  nameOf,
  summary,
  warnings = [],
}: ShotBreakdownProps) => {
  const [chosen, setChosen] = useState<string>();
  const groups = groupsOf(pellets, nameOf);
  const group = groups.find(({ id }) => id === chosen) ?? groups[0];
  return {
    groups: {
      label: 'Pellets that landed alike',
      options: groups.map(({ id, label, detail, color }) => ({
        id,
        label,
        detail,
        ...(color !== undefined && { color }),
      })),
      value: group?.id,
      onChange: setChosen,
    },
    factors: group && factorTableOf(group, summary.types, nameOf),
    warnings,
  };
};
