import { formatStat } from '@/format/numbers';

import { placeIn, ticksOf } from '../time';
import type { TimeAxisProps } from './TimeAxis';

/** Each tick's seconds and place: the first starts at its time, the last ends at it, the rest centre on it. */
export const useTimeAxis = (props: TimeAxisProps) => {
  const { start = 0, end, steps } = props;
  const ticks = ticksOf(end - start, steps).map((t) => start + t);
  return {
    ticks: ticks.map((t, index) => {
      const shift = index === 0 ? '0' : index === ticks.length - 1 ? '-100%' : '-50%';
      return {
        label: `${formatStat(t)} s`,
        style: { left: placeIn(t, props), transform: `translateX(${shift})` },
      };
    }),
  };
};
