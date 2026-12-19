import { buildPaint } from '../buildColours';
import { timeTicksOf } from '../fightRows';
import { fightWordsOf } from '../fightWords';
import type { CompareFightProps } from './CompareFight';

/** The first tick starts at its time, the last ends at it, the rest centre on it. */
const shiftOf = (index: number, count: number) => {
  if (index === 0) return 'translateX(0)';
  return index === count - 1 ? 'translateX(-100%)' : 'translateX(-50%)';
};

/** Whether the fights are Monte Carlo, the health's legend, and the time axis under both graphs. */
export const useCompareFight = (props: CompareFightProps) => {
  const { builds, end, isStale, isOutOfDate, isGroup } = props;
  const ticks = timeTicksOf(end);
  return {
    words: fightWordsOf(isGroup),
    span: builds.length,
    isMonteCarlo: builds.some(({ spread }) => spread !== undefined),
    isOutOfDate: isOutOfDate === true,
    // Out of date, it waits for Run, which its tag says (ABA-321).
    isUpdating: isStale === true && isOutOfDate !== true,
    legend: builds.flatMap(({ id, name, colour, run }) =>
      run === undefined ? [] : [{ id, name, paint: buildPaint(colour) }],
    ),
    axis: ticks.map(({ label, left }, index) => ({
      label,
      style: { left, transform: shiftOf(index, ticks.length) },
    })),
  };
};
