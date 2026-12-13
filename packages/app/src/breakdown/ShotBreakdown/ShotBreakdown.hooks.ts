import { useState } from 'react';

import type { NameOf } from '@/format/warnings';

import { type Carrier, carrierOf, extraGroupsOf } from '../extras';
import { factorTableOf, groupsOf, type PelletGroup } from '../pellets';
import { type TickGroup, tickGroupsOf, tickTableOf } from '../ticks';
import type { ShotBreakdownProps } from './ShotBreakdown';

type Cards = {
  readonly groups: readonly PelletGroup[];
  readonly carrier: Carrier | undefined;
  readonly ticks: readonly TickGroup[];
  readonly nameOf: NameOf;
};

/** A card for each group of pellets and of extra hits, then for each tick, after a label. */
const optionsOf = ({ groups, carrier, ticks }: Cards) => [
  ...groups.map(({ id, label, detail, color }) => ({
    id,
    label,
    detail,
    ...(color !== undefined && { color }),
  })),
  ...(carrier === undefined
    ? []
    : [{ id: carrier.id, label: carrier.label, detail: carrier.detail }]),
  ...ticks.map(({ id, label, detail }, index) => ({
    id,
    label,
    detail,
    ...(index === 0 && { section: 'Ticks' }),
  })),
];

/** The tick or extra hit picked and its factors, or else the pellets picked, the first to start. */
const pickedOf = (chosen: string | undefined, { groups, carrier, ticks, nameOf }: Cards) => {
  const tick = ticks.find(({ id }) => id === chosen);
  if (tick !== undefined) return { id: tick.id, factors: tickTableOf(tick, nameOf) };
  if (carrier !== undefined && carrier.id === chosen)
    return { id: carrier.id, factors: carrier.table };
  const group = groups.find(({ id }) => id === chosen) ?? groups[0];
  return { id: group?.id, factors: group && factorTableOf(group, nameOf) };
};

/**
 * The pellets that landed alike as cards, and the extra hits, then the DoTs they set off under
 * Ticks, one picked at a time, the first pellets to start: the factors of the one picked.
 */
export const useShotBreakdown = (props: ShotBreakdownProps) => {
  const { pellets, extras = [], nameOf, warnings = [] } = props;
  const [chosen, setChosen] = useState<string>();
  const cards = {
    groups: [...groupsOf(pellets, nameOf), ...extraGroupsOf(extras, nameOf)],
    carrier: carrierOf(pellets, nameOf),
    ticks: tickGroupsOf(pellets, nameOf),
    nameOf,
  };
  const picked = pickedOf(chosen, cards);
  return {
    groups: {
      label: 'The shot’s pellets, and the ticks it set off',
      options: optionsOf(cards),
      value: picked.id,
      onChange: setChosen,
    },
    factors: picked.factors,
    warnings,
  };
};
