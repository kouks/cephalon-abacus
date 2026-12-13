import { useState } from 'react';

import type { NameOf } from '@/format/warnings';

import { factorTableOf, groupsOf, type PelletGroup } from '../pellets';
import { type TickGroup, tickGroupsOf, tickTableOf } from '../ticks';
import type { ShotBreakdownProps } from './ShotBreakdown';

/** A card for each group of pellets, then for each tick, after a label. */
const optionsOf = (groups: readonly PelletGroup[], ticks: readonly TickGroup[]) => [
  ...groups.map(({ id, label, detail, color }) => ({
    id,
    label,
    detail,
    ...(color !== undefined && { color }),
  })),
  ...ticks.map(({ id, label, detail }, index) => ({
    id,
    label,
    detail,
    ...(index === 0 && { section: 'Ticks' }),
  })),
];

type Cards = {
  readonly groups: readonly PelletGroup[];
  readonly ticks: readonly TickGroup[];
  readonly nameOf: NameOf;
};

/** The tick picked and its factors, or else the pellets picked, the first to start. */
const pickedOf = (chosen: string | undefined, { groups, ticks, nameOf }: Cards) => {
  const tick = ticks.find(({ id }) => id === chosen);
  if (tick !== undefined) return { id: tick.id, factors: tickTableOf(tick, nameOf) };
  const group = groups.find(({ id }) => id === chosen) ?? groups[0];
  return { id: group?.id, factors: group && factorTableOf(group, nameOf) };
};

/**
 * The pellets that landed alike as cards, then the DoTs they set off under Ticks, one picked at a
 * time, the first pellets to start: the factors of the pellet or the tick picked.
 */
export const useShotBreakdown = ({ pellets, nameOf, warnings = [] }: ShotBreakdownProps) => {
  const [chosen, setChosen] = useState<string>();
  const groups = groupsOf(pellets, nameOf);
  const ticks = tickGroupsOf(pellets, nameOf);
  const picked = pickedOf(chosen, { groups, ticks, nameOf });
  return {
    groups: {
      label: 'The shot’s pellets, and the ticks it set off',
      options: optionsOf(groups, ticks),
      value: picked.id,
      onChange: setChosen,
    },
    factors: picked.factors,
    warnings,
  };
};
