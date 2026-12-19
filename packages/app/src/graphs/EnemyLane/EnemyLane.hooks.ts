import { formatSeconds } from '@/format/numbers';
import { defined } from '@/ui/props';

import { isIn, placeIn, widthIn } from '../time';
import type { EnemyLaneProps } from './EnemyLane';

/** "Lancer 3: never the target, died at 6.2 s", "Bombard 1: the target from 1.17 to 1.67 s, died at 1.67 s". */
const summaryOf = ({ name, stretches, diedAt }: EnemyLaneProps) => {
  const held = stretches.map(
    ({ t, until }) => `the target from ${formatSeconds(t)} to ${formatSeconds(until)}`,
  );
  const end = diedAt === undefined ? 'lived' : `died at ${formatSeconds(diedAt)}`;
  return `${name}: ${[...(held.length === 0 ? ['never the target'] : held), end].join(', ')}`;
};

/** The lane in words, and its line, bars and mark where they are in the window. */
export const useEnemyLane = (props: EnemyLaneProps) => {
  const { name, role, isHollow = false, lasted, diedAt, stretches, start = 0, end } = props;
  const place = (t: number, until: number) => ({
    left: placeIn(t, props),
    width: widthIn(t, until, props),
  });
  const until = diedAt ?? lasted;
  return {
    name,
    mark: { role, isHollow },
    frame: { end, ...defined({ start: props.start, marks: props.marks }) },
    summary: summaryOf(props),
    life: until > start ? place(0, until) : undefined,
    bars: stretches
      .filter((stretch) => isIn(stretch.t, stretch.until, props))
      .map((stretch) => ({ id: String(stretch.t), style: place(stretch.t, stretch.until) })),
    death:
      diedAt !== undefined && diedAt >= start && diedAt <= end
        ? { left: placeIn(diedAt, props) }
        : undefined,
  };
};
