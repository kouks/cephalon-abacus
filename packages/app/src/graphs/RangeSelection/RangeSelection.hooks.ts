import { type PointerEvent, useState } from 'react';

import { leftOf, shareAcross, type Range, widthOf } from '../time';
import type { RangeSelectionProps } from './RangeSelection';
import * as styles from './RangeSelection.css';

/** Steps a second: a drag and the arrow keys both land on the series' 0.1 s. */
const PER_SECOND = 10;
const STEP = 1 / PER_SECOND;
/** A drag shorter than this share of the plot is a click. */
const LEAST = 0.01;

const THUMBS = [
  { index: 0, 'aria-label': 'Start' },
  { index: 1, 'aria-label': 'End' },
] as const;

type SetRange = (from: number, until: number) => void;

/** A drag across the plot: where it started, and the stretch to where the pointer is, on the step. */
const useDrag = (end: number, setRange: SetRange) => {
  const [anchor, setAnchor] = useState<number>();
  const timeOf = (event: PointerEvent<HTMLElement>) =>
    Math.min(end, Math.round(shareAcross(event) * end * PER_SECOND) / PER_SECOND);
  const handleEnd = () => {
    setAnchor(undefined);
  };
  return {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      if (event.button !== 0) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      setAnchor(timeOf(event));
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      if (anchor === undefined) return;
      const t = timeOf(event);
      if (Math.abs(t - anchor) >= LEAST * end) setRange(Math.min(t, anchor), Math.max(t, anchor));
    },
    onPointerUp: handleEnd,
    onPointerCancel: handleEnd,
  };
};

/** The window framed, and what lies outside it shaded, all from the one range the handles sit on. */
const shownOf = (end: number, { from, until }: Range) => ({
  before: { left: 0, width: leftOf(from, end) },
  frame: { left: leftOf(from, end), width: widthOf(from, until, end) },
  after: { left: leftOf(until, end), right: 0 },
});

/**
 * React Aria keeps a handle on the steps, so an end that falls between two is out of its reach: the
 * last step it reaches stands for the end. A hair over a whole step, so 0.3 s isn't 2.9999… steps.
 */
const reachOf = (end: number) => Math.floor(end * PER_SECOND + 1e-9) / PER_SECOND;

/** The whole run is no range. */
const rangeOf = (from: number, until: number, end: number) =>
  from <= 0 && until >= end - STEP / 2 ? undefined : { from, until };

const isSame = (one: Range | undefined, other: Range | undefined) =>
  one?.from === other?.from && one?.until === other?.until;

/** The range as a drag sets it, and as the slider's two edges, each a handle of its own. */
export const useRangeSelection = ({ label, end, range, onChange }: RangeSelectionProps) => {
  // A move that lands on the same steps changes nothing, so every view isn't drawn again for it.
  const setRange: SetRange = (from, until) => {
    const next = rangeOf(from, until, end);
    if (!isSame(next, range)) onChange(next);
  };
  const { from, until } = range ?? { from: 0, until: end };
  const edges = [from, until] as const;
  return {
    area: useDrag(end, setRange),
    shown: shownOf(end, { from, until }),
    slider: {
      'aria-label': label,
      minValue: 0,
      maxValue: end,
      step: STEP,
      value: [from, until],
      formatOptions: { style: 'unit', unit: 'second', maximumFractionDigits: 1 } as const,
      onChange: ([start = 0, stop = end]: number[]) => {
        setRange(start, stop >= reachOf(end) ? end : stop);
      },
    },
    thumbs: THUMBS.map((thumb) => ({
      ...thumb,
      className: styles.handle,
      // On the frame's edge, where React Aria would put it on the step before an end between two.
      style: { left: leftOf(edges[thumb.index], end), transform: 'translateX(-50%)' },
    })),
  };
};
