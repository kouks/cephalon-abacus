import { assignInlineVars } from '@vanilla-extract/dynamic';

import type { LineSeriesProps } from './LineSeries';
import { lineColor } from './LineSeries.css';

const clamp = (share: number) => Math.min(Math.max(share, 0), 1);

type Point = LineSeriesProps['points'][number];

/** The points in the window, the value it starts at first: a step holds until the next. */
const inWindow = (points: readonly Point[], start: number, end: number): readonly Point[] => {
  const before = points.findLast(({ t }) => t <= start);
  const within = points.filter(({ t }) => t > start && t <= end);
  return before === undefined ? within : [{ t: start, value: before.value }, ...within];
};

/**
 * The points in the SVG's 1000 by 100 box, as steps: a value holds until the next changes it, as
 * the engine's state does, and the last until the line stops.
 */
export const useLineSeries = (props: LineSeriesProps) => {
  const { points: all, start = 0, end, most, color } = props;
  const stop = Math.min(props.until ?? end, end);
  const x = (t: number) => (clamp((t - start) / (end - start)) * 1000).toFixed(2);
  const y = (value: number) => (100 - clamp(most > 0 ? value / most : 0) * 100).toFixed(2);
  const points = inWindow(all, start, stop);
  const steps = points.flatMap(({ t, value }, index) => {
    const before = points[index - 1];
    const step = before === undefined ? [] : [`${x(t)},${y(before.value)}`];
    return [...step, `${x(t)},${y(value)}`];
  });
  const last = points.at(-1);
  return {
    points: [...steps, ...(last === undefined ? [] : [`${x(stop)},${y(last.value)}`])].join(' '),
    style: assignInlineVars({ [lineColor]: color }),
  };
};
