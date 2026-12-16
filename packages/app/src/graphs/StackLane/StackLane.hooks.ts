import { useCallback, useState } from 'react';

import { formatShare, formatStat } from '@/format/numbers';

import { procMarksOf, procTextOf } from '../procMarks';
import type { StackLaneProps } from './StackLane';

/** Room under the marks: the steps reach 70% of the lane's height at their most. */
const TOP = 30;
/** A step this much of the window wide or more says its count. */
const WIDE = 4;

type Stretch = { readonly t: number; readonly until: number; readonly value: number };

/** The steps cut to the window, each from where it starts until the next. */
const stretchesOf = ({ steps, start = 0, end }: StackLaneProps): readonly Stretch[] =>
  steps
    .map(({ t, value }, index) => ({
      t: Math.max(t, start),
      until: Math.min(steps[index + 1]?.t ?? end, end),
      value,
    }))
    .filter(({ t, until }) => until > t);

/** The steps as an SVG line and the area under it, in a 100 by 100 box. */
const pathsOf = (
  stretches: readonly Stretch[],
  x: (t: number) => number,
  y: (v: number) => number,
) => {
  const steps = stretches
    .map(({ t, until, value }) => `${String(x(t))} ${String(y(value))} H ${String(x(until))}`)
    .join(' L ');
  const first = stretches[0];
  if (first === undefined) return { line: '', area: '' };
  return { line: `M ${steps}`, area: `M ${String(x(first.t))} 100 L ${steps} V 100 Z` };
};

/** The lane's width in pixels, measured as it changes; jsdom has no ResizeObserver, so tests keep 0. */
const useWidth = () => {
  const [width, setWidth] = useState(0);
  // A stable ref, so React doesn't observe the lane again on every render.
  const ref = useCallback((element: HTMLDivElement | null) => {
    if (element === null || typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(([entry]) => {
      setWidth(entry?.contentRect.width ?? 0);
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
    };
  }, []);
  return { ref, width };
};

/** Its steps, counts, proc marks and uptime in the window, and the lane in words. */
export const useStackLane = (props: StackLaneProps) => {
  const { ref, width } = useWidth();
  const { label, most, procs, start = 0, end } = props;
  const length = end - start;
  const x = (t: number) => (length > 0 ? ((t - start) / length) * 100 : 0);
  const y = (value: number) => 100 - (most > 0 ? Math.min(value / most, 1) : 0) * (100 - TOP);
  const stretches = stretchesOf(props);
  const up = stretches.filter(({ value }) => value > 0);
  const upTime = up.reduce((sum, { t, until }) => sum + until - t, 0);
  const shown = procs.filter(({ t }) => t >= start && t <= end);
  return {
    ref,
    start,
    ...pathsOf(stretches, x, y),
    uptime: formatShare(length > 0 ? upTime / length : 0),
    summary: `${label}: ${formatStat(shown.reduce((sum, { count }) => sum + count, 0))} procs, at most ${formatStat(Math.max(0, ...up.map(({ value }) => value)))} stacks, up ${formatShare(length > 0 ? upTime / length : 0)} of the window`,
    counts: up
      .filter(({ t, until }) => x(until) - x(t) >= WIDE)
      .map(({ t, until, value }) => ({
        key: String(t),
        text: formatStat(value),
        style: { left: `${String((x(t) + x(until)) / 2)}%`, top: `${String(y(value))}%` },
      })),
    procs: procMarksOf(shown, { x, width }).map(({ t, count }) => ({
      key: String(t),
      text: procTextOf(count),
      style: { left: `${String(x(t))}%` },
    })),
  };
};
