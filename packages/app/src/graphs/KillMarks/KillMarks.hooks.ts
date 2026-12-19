import { type PointerEvent, useId, useState } from 'react';

import { isIn, placeIn, shareAcross } from '../time';
import type { KillMarksProps } from './KillMarks';
import type { Kill } from '../events';

/** How far from a mark the pointer still finds it, in pixels. */
const NEAR = 10;

/** "Killed at 28.02 s, Kuva Lancer 6, By: An Ignite tick, The target: Never". */
const wordsOf = ({ tip: { title, heading, rows } }: Kill) =>
  [
    title,
    heading,
    ...rows.map(({ label, value, detail }) =>
      [`${label}: ${value}`, ...(detail === undefined ? [] : [detail])].join(', '),
    ),
  ].join(', ');

type Scale = { readonly start: number; readonly end: number };

/** The mark under the pointer, or the nearest to it within reach. */
const markUnder = (event: PointerEvent<HTMLElement>, kills: readonly Kill[], scale: Scale) => {
  const { width } = event.currentTarget.getBoundingClientRect();
  const seconds = scale.end - scale.start;
  const t = scale.start + shareAcross(event) * seconds;
  const away = ({ t: at }: Kill) => (Math.abs(at - t) / seconds) * width;
  const near = kills.filter((kill) => away(kill) <= NEAR);
  return near.toSorted((one, other) => away(one) - away(other))[0];
};

/** Each mark's place, the slider that moves between them, and the tooltip of the one under the pointer or focused. */
export const useKillMarks = ({ kills, start = 0, end }: KillMarksProps) => {
  const scale = { start, end };
  const descriptionId = useId();
  const [at, setAt] = useState(0);
  const [isFocused, setFocused] = useState(false);
  const [hovered, setHovered] = useState<string>();
  const shown = kills.filter(({ t }) => isIn(t, undefined, scale));
  const index = Math.min(at, shown.length - 1);
  const on = shown[index];
  const told = shown.find(({ id }) => id === hovered) ?? (isFocused ? on : undefined);
  const hover = (event: PointerEvent<HTMLElement>) =>
    setHovered(markUnder(event, shown, scale)?.id);
  return {
    lane: {
      onPointerMove: hover,
      onPointerDown: hover,
      onPointerLeave: () => setHovered(undefined),
      onFocus: () => setFocused(true),
      onBlur: () => setFocused(false),
    },
    marks: shown.map(({ id, t, role, isHollow, count }) => ({
      ...{ id, role, isHollow },
      style: { left: placeIn(t, scale) },
      more: count > 1 ? `+${String(count - 1)}` : undefined,
    })),
    slider: {
      'aria-label': 'Kills',
      minValue: 0,
      maxValue: Math.max(shown.length - 1, 0),
      value: Math.max(index, 0),
      onChange: setAt,
    },
    thumb: {
      'aria-describedby': descriptionId,
      style: on === undefined ? {} : { left: placeIn(on.t, scale) },
    },
    description: { id: descriptionId, text: on === undefined ? '' : wordsOf(on) },
    tooltip: told && { tip: told.tip, t: told.t, ...scale },
  };
};
