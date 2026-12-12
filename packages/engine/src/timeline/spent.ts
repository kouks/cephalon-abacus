import { conditionalKey } from '@/build/conditionals';
import type { Conditional } from '@/build/types';

import type { PelletHit } from './pellet';
import type { Statuses } from './statuses';
import { isEarning } from './switches';
import type { Happened } from './triggers';
import { isOwn } from './triggers';

/** Whether a hit's attack counted a switch's stacks: one of its contributions is the switch's. */
const counted =
  (key: string) =>
  ({ built }: PelletHit): boolean =>
    [...built.totals.values()].some(({ contributions }) =>
      contributions.some(
        ({ source, conditional }) =>
          conditional !== undefined && conditionalKey(source.id, conditional.trigger) === key,
      ),
    );

/**
 * The switches once a shot has gone (BIBLE §13): one whose stacks are `spent` loses them all to the
 * first shot whose hits counted them and got to the enemy. A heavy attack spends Melee Animosity's,
 * a swing doesn't, as its effects don't reach a swing. Ticks spend none.
 */
export const spentBy = (
  conditionals: readonly Conditional[],
  switches: Statuses,
  { event, hits }: Pick<Happened, 'event' | 'hits'>,
): Statuses => {
  if (event.kind !== 'fire') return switches;
  const landed = hits.filter(isOwn);
  const used = conditionals
    .filter(isEarning)
    .filter(({ key, stacking }) => stacking.decay === 'spent' && landed.some(counted(key)));
  if (used.length === 0) return switches;
  const kept = new Map(switches);
  for (const { key } of used) kept.delete(key);
  return kept;
};
