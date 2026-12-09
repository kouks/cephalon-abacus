import { assignInlineVars } from '@vanilla-extract/dynamic';
import { type PointerEvent, useId } from 'react';

import { barAt, type Bar, barToward } from '../series';
import { heightOf, leftOf, shareAcross, widthOf } from '../time';
import type { BarSeriesProps } from './BarSeries';
import * as styles from './BarSeries.css';

const totalOf = (segments: Bar['segments']) => segments.reduce((sum, { value }) => sum + value, 0);

/** The slider's step: the narrowest bar, so the arrow keys reach each one. */
const stepOf = (bars: readonly Bar[]) => Math.min(...bars.map(({ t, until }) => until - t));

type Scale = { readonly start: number; readonly end: number };

/** A stretch's place across the plot, which runs from `start` to `end`. */
const placeOf = (t: number, until: number, { start, end }: Scale) => ({
  left: leftOf(t - start, end - start),
  width: widthOf(t - start, until - start, end - start),
});

const barStyles = (bars: readonly Bar[], scale: Scale) => {
  const most = Math.max(0, ...bars.map(({ segments }) => totalOf(segments)));
  return bars.map(({ id, t, until, segments }) => {
    const total = totalOf(segments);
    return {
      id,
      style: { ...placeOf(t, until, scale), height: heightOf(total, most) },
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
export const useBarSeries = (props: BarSeriesProps) => {
  const { label, bars, start = 0, end, selected, onSelect } = props;
  const scale = { start, end };
  const descriptionId = useId();
  const picked = bars.find(({ id }) => id === selected);
  const on = picked ?? bars[0];
  const pick = (bar: Bar | undefined) => {
    if (bar !== undefined) onSelect(bar.id);
  };
  return {
    plot: {
      onPointerDown: (event: PointerEvent<HTMLElement>) => {
        pick(barAt(bars, start + shareAcross(event) * (end - start)));
      },
    },
    slider: {
      ...sliderOf(bars, on),
      'aria-label': label,
      onChange: (t: number) => {
        pick(barToward(bars, on?.t ?? 0, t));
      },
    },
    thumb: {
      'aria-describedby': descriptionId,
      className: picked === undefined ? styles.thumb : styles.picked,
      style: on === undefined ? {} : { ...placeOf(on.t, on.until, scale), transform: 'none' },
    },
    description: { id: descriptionId, text: picked?.label ?? 'None picked' },
    bars: barStyles(bars, scale),
  };
};
