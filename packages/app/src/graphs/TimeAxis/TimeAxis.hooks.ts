import { formatStat } from '@/format/numbers';

import { leftOf, ticksOf } from '../time';
import type { TimeAxisProps } from './TimeAxis';

/** Each tick's seconds and place: the first starts at its time, the last ends at it, the rest centre on it. */
export const useTimeAxis = ({ end, steps }: TimeAxisProps) => {
  const ticks = ticksOf(end, steps);
  return {
    ticks: ticks.map((t, index) => {
      const shift = index === 0 ? '0' : index === ticks.length - 1 ? '-100%' : '-50%';
      return {
        label: `${formatStat(t)} s`,
        style: { left: leftOf(t, end), transform: `translateX(${shift})` },
      };
    }),
  };
};
