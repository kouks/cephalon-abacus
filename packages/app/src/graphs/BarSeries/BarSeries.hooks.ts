import { assignInlineVars } from '@vanilla-extract/dynamic';
import { type PointerEvent, useId } from 'react';

import { barAt, type Bar, nearestBar } from '../series';
import { heightOf, leftOf, widthOf } from '../time';
import type { BarSeriesProps } from './BarSeries';
import * as styles from './BarSeries.css';

const totalOf = (segments: Bar['segments']) => segments.reduce((sum, { value }) => sum + value, 0);

/** The slider's step: the narrowest bar, so the arrow keys reach each one. */
const stepOf = (bars: readonly Bar[]) => Math.min(...bars.map(({ t, until }) => until - t));

const barStyles = (bars: readonly Bar[], end: number) => {
  const most = Math.max(0, ...bars.map(({ segments }) => totalOf(segments)));
  return bars.map(({ id, t, until, segments }) => {
    const total = totalOf(segments);
    return {
      id,
      style: { left: leftOf(t, end), width: widthOf(t, until, end), height: heightOf(total, most) },
      segments: segments.map(({ key, value, color, isHatched = false }) => ({
        key,
        isHatched,
        style: {
          height: heightOf(value, total),
          ...assignInlineVars({ [styles.segmentColor]: color }),
        },
      })),
    };
  });
};

/** The slider's range, from the first bar's start to the last's, in seconds. */
const sliderOf = (bars: readonly Bar[], on: Bar | undefined) => ({
  minValue: bars[0]?.t ?? 0,
  maxValue: bars.at(-1)?.t ?? 0,
  step: stepOf(bars),
  value: on?.t ?? 0,
  formatOptions: { style: 'unit', unit: 'second', maximumFractionDigits: 2 } as const,
});

/** Each bar's place and height against the tallest, and the slider that picks one. */
export const useBarSeries = ({ label, bars, end, selected, onSelect }: BarSeriesProps) => {
  const descriptionId = useId();
  const picked = bars.find(({ id }) => id === selected);
  const on = picked ?? bars[0];
  const pick = (bar: Bar | undefined) => {
    if (bar !== undefined) onSelect(bar.id);
  };
  return {
    plot: {
      onPointerDown: ({ clientX, currentTarget }: PointerEvent<HTMLElement>) => {
        const { left, width } = currentTarget.getBoundingClientRect();
        pick(barAt(bars, ((clientX - left) / width) * end));
      },
    },
    slider: {
      ...sliderOf(bars, on),
      'aria-label': label,
      onChange: (t: number) => {
        pick(nearestBar(bars, t));
      },
    },
    thumb: {
      'aria-describedby': descriptionId,
      className: picked === undefined ? styles.thumb : styles.picked,
      style:
        on === undefined
          ? {}
          : { left: leftOf(on.t, end), width: widthOf(on.t, on.until, end), transform: 'none' },
    },
    description: { id: descriptionId, text: picked?.label ?? 'None picked' },
    bars: barStyles(bars, end),
  };
};
