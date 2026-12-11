import { assignInlineVars } from '@vanilla-extract/dynamic';
import { type PointerEvent, useId, useRef, useState } from 'react';

import { placeIn } from '../time';
import type { TimeCursorProps } from './TimeCursor';
import * as styles from './TimeCursor.css';

/** The arrow keys' step, in seconds. */
const STEP = 0.1;

type Reading = ReturnType<TimeCursorProps['readingAt']>;

/** The reading in one line, for screen readers: "At 10.9 s. Felarx: reloading, 3.35 s left." */
const wordsOf = ({ title, sections }: Reading) =>
  [
    title,
    ...sections.flatMap(({ rows }) => rows.map(({ label, value }) => `${label}: ${value}`)),
  ].join('. ');

/** The tooltip toward the plot's middle, so it stays inside it. */
const tipStyle = (t: number, { start = 0, end }: TimeCursorProps) => {
  const at = placeIn(t, { start, end });
  return assignInlineVars(
    (t - start) / (end - start) > 0.5
      ? { [styles.tipRight]: `calc(100% - ${at} + 8px)` }
      : { [styles.tipLeft]: `calc(${at} + 8px)` },
  );
};

/**
 * The line at the moment read. React Aria puts a thumb at its value, which it snaps to the step,
 * and centres it on the track's middle; the pointer reads between steps, and the line runs from top
 * to bottom.
 */
const thumbStyle = (t: number | undefined, { start = 0, end }: TimeCursorProps) => ({
  transform: 'translateX(-50%)',
  ...(t !== undefined && { left: placeIn(t, { start, end }) }),
});

/** The slider's range and step, in seconds, at the cursor or the start. */
const sliderOf = (t: number | undefined, { start = 0, end }: TimeCursorProps) => ({
  'aria-label': 'Time',
  minValue: start,
  maxValue: end,
  step: STEP,
  value: t ?? start,
  formatOptions: { style: 'unit', unit: 'second', maximumFractionDigits: 1 } as const,
});

/** The moment under the pointer, or the slider's while it has focus, and what every row says then. */
export const useTimeCursor = (props: TimeCursorProps) => {
  const { start = 0, end, readingAt } = props;
  const plot = useRef<HTMLDivElement>(null);
  const descriptionId = useId();
  const [t, setT] = useState<number>();
  const [isFocused, setFocused] = useState(false);
  const follow = ({ clientX }: PointerEvent) => {
    const box = plot.current?.getBoundingClientRect();
    if (box === undefined || box.width === 0) return;
    const share = (clientX - box.left) / box.width;
    setT(share < 0 || share > 1 ? undefined : start + share * (end - start));
  };
  const reading = t === undefined ? undefined : readingAt(t);
  return {
    area: {
      onPointerMove: follow,
      onPointerDown: follow,
      onPointerLeave: () => !isFocused && setT(undefined),
    },
    plot,
    slider: { ...sliderOf(t, props), onChange: (value: number) => setT(value) },
    thumb: {
      'aria-describedby': descriptionId,
      className: t === undefined ? styles.hidden : styles.thumb,
      style: thumbStyle(t, props),
      onFocus: () => {
        setFocused(true);
        setT(t ?? start);
      },
      onBlur: () => {
        setFocused(false);
        setT(undefined);
      },
    },
    description: { id: descriptionId, text: reading ? wordsOf(reading) : 'Move to read every row' },
    tip: reading && t !== undefined ? { reading, style: tipStyle(t, props) } : undefined,
  };
};
