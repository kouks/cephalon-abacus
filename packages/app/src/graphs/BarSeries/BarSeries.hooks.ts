import { assignInlineVars } from '@vanilla-extract/dynamic';
import { type KeyboardEvent, type PointerEvent, useId, useState } from 'react';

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

type Drawn = Record<'isHatched' | 'isOutlined', boolean | undefined>;

const segmentClass = ({ isHatched, isOutlined }: Drawn) => {
  if (isOutlined === true) return styles.outlined;
  return isHatched === true ? styles.hatched : styles.segment;
};

const barStyles = (bars: readonly Bar[], scale: Scale) => {
  const most = Math.max(0, ...bars.map(({ segments }) => totalOf(segments)));
  return bars.map(({ id, t, until, segments }) => {
    const total = totalOf(segments);
    return {
      id,
      style: { ...placeOf(t, until, scale), height: heightOf(total, most) },
      segments: segments.map(({ key, value, color, isHatched, isOutlined }) => ({
        key,
        className: segmentClass({ isHatched, isOutlined }),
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

/** The tooltip of the bar under the pointer, toward the plot's middle so it stays inside it. */
const tooltipOf = (bar: Bar | undefined, scale: Scale) => {
  if (bar?.tip === undefined) return undefined;
  const middle = (bar.t + bar.until) / 2;
  const isRight = (middle - scale.start) / (scale.end - scale.start) > 0.5;
  const at = leftOf(middle - scale.start, scale.end - scale.start);
  return {
    tip: bar.tip,
    style: isRight ? { right: `calc(100% - ${at} + 8px)` } : { left: `calc(${at} + 8px)` },
  };
};

/** The slider's thumb over the bar it is on, outlined once that is picked. */
const thumbOf = (on: Bar | undefined, isPicked: boolean, scale: Scale) => ({
  className: isPicked ? styles.picked : styles.thumb,
  style: on === undefined ? {} : { ...placeOf(on.t, on.until, scale), transform: 'none' },
});

/** Each bar's place and height against the tallest, the slider that picks one, and the tooltip. */
export const useBarSeries = (props: BarSeriesProps) => {
  const { label, bars, start = 0, end, selected, onSelect } = props;
  const scale = { start, end };
  const descriptionId = useId();
  const [hovered, setHovered] = useState<string>();
  const picked = bars.find(({ id }) => id === selected);
  const on = picked ?? bars[0];
  const barUnder = (event: PointerEvent<HTMLElement>) =>
    barAt(bars, start + shareAcross(event) * (end - start));
  const pick = (bar: Bar | undefined) => {
    if (bar !== undefined) onSelect?.(bar.id);
  };
  return {
    plot: {
      onPointerDown: (event: PointerEvent<HTMLElement>) => pick(barUnder(event)),
      onPointerMove: (event: PointerEvent<HTMLElement>) => setHovered(barUnder(event)?.id),
      onPointerLeave: () => setHovered(undefined),
      // Enter on the slider picks the bar its thumb is on, the first before any is picked.
      onKeyDown: ({ key }: KeyboardEvent) => key === 'Enter' && pick(on),
    },
    slider: onSelect && {
      ...sliderOf(bars, on),
      'aria-label': label,
      onChange: (t: number) => pick(barToward(bars, on?.t ?? 0, t)),
    },
    thumb: {
      'aria-describedby': descriptionId,
      ...thumbOf(on, picked !== undefined, scale),
    },
    description: { id: descriptionId, text: picked?.label ?? 'None picked' },
    bars: barStyles(bars, scale),
    // A picture alone, the overview, has nothing to say of a bar.
    tooltip:
      onSelect &&
      tooltipOf(
        bars.find(({ id }) => id === hovered),
        scale,
      ),
  };
};
