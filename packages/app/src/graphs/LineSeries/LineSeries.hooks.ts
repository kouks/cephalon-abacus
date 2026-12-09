import { assignInlineVars } from '@vanilla-extract/dynamic';

import type { LineSeriesProps } from './LineSeries';
import { lineColor } from './LineSeries.css';

const clamp = (share: number) => Math.min(Math.max(share, 0), 1);

/**
 * The points in the SVG's 1000 by 100 box, as steps: a value holds until the next changes it, as
 * the engine's state does.
 */
export const useLineSeries = ({ points, end, most, color }: LineSeriesProps) => {
  const x = (t: number) => (clamp(t / end) * 1000).toFixed(2);
  const y = (value: number) => (100 - clamp(most > 0 ? value / most : 0) * 100).toFixed(2);
  const steps = points.flatMap(({ t, value }, index) => {
    const before = points[index - 1];
    const step = before === undefined ? [] : [`${x(t)},${y(before.value)}`];
    return [...step, `${x(t)},${y(value)}`];
  });
  const last = points.at(-1);
  return {
    points: [...steps, ...(last === undefined ? [] : [`${x(end)},${y(last.value)}`])].join(' '),
    style: assignInlineVars({ [lineColor]: color }),
  };
};
