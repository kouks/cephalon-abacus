import { formatSeconds } from '@/format/numbers';
import { defined } from '@/ui/props';

import { isIn, placeIn, widthIn } from '../time';
import type { TargetLaneProps } from './TargetLane';

/** The row's frame, and each stretch's place in the window. */
export const useTargetLane = ({ summary, stretches, ...props }: TargetLaneProps) => ({
  summary,
  frame: { end: props.end, ...defined({ start: props.start, marks: props.marks }) },
  boxes: stretches
    .filter(({ t, until }) => isIn(t, until, props))
    .map(({ id, t, until, name, role }) => ({
      ...{ id, name, role },
      title: `${name}, the target from ${formatSeconds(t)} to ${formatSeconds(until)}`,
      style: { left: placeIn(t, props), width: widthIn(t, until, props) },
    })),
});
