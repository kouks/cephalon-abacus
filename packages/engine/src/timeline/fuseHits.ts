import type { TimelineEvent } from './events';
import type { Fighting } from './fighting';
import { presenceOf } from './statuses';

/** How likely a stack of a status whose time is up is still on an enemy alive. */
const dueOn = ({ foes }: Fighting, { status, at }: { status: string; at: number }) =>
  presenceOf(
    foes.flatMap(({ enemy, diedAt }) =>
      diedAt === undefined
        ? (enemy.statuses.get(status) ?? []).filter(
            ({ dot, endsAt }) => dot !== undefined && endsAt <= at,
          )
        : [],
    ),
  );

/**
 * How much of a hit a fuse running out is: Blast's count as one (Secondary Enervate's page), and those
 * of one moment as one together, on however many enemies, so only the last of them counts. One that
 * went off early, at 10 stacks or on a death, is off the enemy by then, and counts as none.
 */
export const fuseHits = (event: TimelineEvent, before: Fighting, after: Fighting): number =>
  event.kind === 'fuseEnd' ? dueOn(before, event) - dueOn(after, event) : 0;
