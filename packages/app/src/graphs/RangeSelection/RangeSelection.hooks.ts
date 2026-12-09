import { type PointerEvent, useState } from 'react';

import { shareAcross } from '../time';
import type { RangeSelectionProps } from './RangeSelection';
import * as styles from './RangeSelection.css';

/** Seconds the keyboard moves an edge: the series' step. */
const STEP = 0.1;
/** A drag shorter than this share of the plot is a click. */
const LEAST = 0.01;

const THUMBS = [
  { index: 0, 'aria-label': 'Start' },
  { index: 1, 'aria-label': 'End' },
] as const;

type SetRange = (from: number, until: number) => void;

/** A drag across the plot: where it started, and the stretch to where the pointer is. */
const useDrag = (end: number, setRange: SetRange) => {
  const [anchor, setAnchor] = useState<number>();
  const timeOf = (event: PointerEvent<HTMLElement>) => shareAcross(event) * end;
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

/** The range as a drag sets it, and as the slider's two edges. */
export const useRangeSelection = ({ label, end, range, onChange }: RangeSelectionProps) => {
  const setRange: SetRange = (from, until) => {
    onChange(from <= 0 && until >= end - STEP / 2 ? undefined : { from, until });
  };
  return {
    area: useDrag(end, setRange),
    slider: {
      'aria-label': label,
      minValue: 0,
      maxValue: end,
      step: STEP,
      value: [range?.from ?? 0, range?.until ?? end],
      formatOptions: { style: 'unit', unit: 'second', maximumFractionDigits: 1 } as const,
      onChange: ([from = 0, until = end]: number[]) => {
        setRange(from, until);
      },
    },
    thumbs: THUMBS.map((thumb) => ({
      ...thumb,
      className: range === undefined ? styles.edge : styles.shownEdge,
      style: { transform: 'translateX(-50%)' },
    })),
  };
};
