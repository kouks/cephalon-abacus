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

/** A drag picks from where it started, or moves the window it started in, from where it was. */
type Drag =
  | { readonly kind: 'pick'; readonly anchor: number }
  | { readonly kind: 'move'; readonly grab: number; readonly from: number; readonly until: number };

const onStep = (t: number) => Math.round(t * PER_SECOND) / PER_SECOND;

/** The window moved by as much as the pointer since it was grabbed, its length kept, inside the run. */
const movedOf = ({ grab, from, until }: Drag & { kind: 'move' }, t: number, end: number) => {
  const length = until - from;
  const start = Math.min(Math.max(onStep(from + t - grab), 0), end - length);
  return [start, start + length] as const;
};

/** A grab hand over the window, held while it moves; elsewhere the area's own cursor. */
const cursorOf = (drag: Drag | undefined, isOver: boolean) => {
  if (drag?.kind === 'move') return { style: { cursor: 'grabbing' } };
  return isOver && drag === undefined ? { style: { cursor: 'grab' } } : {};
};

/**
 * A drag across the plot: from outside the window, the stretch from where it started to the
 * pointer; from inside it, the window moved along (ABA-475). Both on the step.
 */
const useDrag = (end: number, range: Range | undefined, setRange: SetRange) => {
  const [drag, setDrag] = useState<Drag>();
  const [isOver, setOver] = useState(false);
  const timeOf = (event: PointerEvent<HTMLElement>) =>
    Math.min(end, onStep(shareAcross(event) * end));
  const isInside = (t: number) => range !== undefined && t > range.from && t < range.until;
  const handleEnd = () => {
    setDrag(undefined);
  };
  return {
    ...cursorOf(drag, isOver),
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      if (event.button !== 0) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      const t = timeOf(event);
      setDrag(
        range && isInside(t) ? { kind: 'move', grab: t, ...range } : { kind: 'pick', anchor: t },
      );
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      const t = timeOf(event);
      setOver(isInside(t));
      if (drag?.kind === 'move') setRange(...movedOf(drag, t, end));
      else if (drag !== undefined && Math.abs(t - drag.anchor) >= LEAST * end)
        setRange(Math.min(t, drag.anchor), Math.max(t, drag.anchor));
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
    area: useDrag(end, range, setRange),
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
