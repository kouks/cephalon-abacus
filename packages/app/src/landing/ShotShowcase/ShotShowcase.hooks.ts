import { useState } from 'react';

import { factorTableOf, groupsOf } from '@/breakdown/pellets';

import type { ShotShowcaseProps } from './ShotShowcase';

/** The shot's groups of pellets, the highest crit on the head picked to start, and its factors. */
export const useShotShowcase = ({ shot }: ShotShowcaseProps) => {
  const [chosen, setChosen] = useState<string>();
  if (shot === undefined) return undefined;
  const { pellets, nameOf, summary } = shot.breakdown;
  const groups = groupsOf(pellets, nameOf);
  const first = groups.findLast(({ hits }) => hits[0]?.part?.id === 'head') ?? groups.at(-1);
  const group = groups.find(({ id }) => id === chosen) ?? first;
  return {
    ...shot,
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
  };
};
