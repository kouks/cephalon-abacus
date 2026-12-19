import { must } from '@abacus/data/assert';

import { simulateNow } from '@/engine/evaluateNow';

import { groupFight } from './groupFight';
import { library } from './library';

/** A group fight some of whose runs clear it: 4 of 10 in 10 s. */
export const groupRunsFight = { ...groupFight, duration: 10 };

export const groupRuns = simulateNow(groupRunsFight, library);

/** The median of those runs, fought again in full, as the analysis draws it. */
export const groupMedianRun = simulateNow(
  { ...groupRunsFight, run: groupRuns.spread?.picks.median ?? 0 },
  library,
);

/** The same fight in expected value, as the app's sample run is. */
export const groupExpectedFight = { ...groupRunsFight, mode: 'expected', run: 0 } as const;

export const groupExpected = simulateNow(groupExpectedFight, library);

const group = must(groupMedianRun.timeline.group, 'It fought a group');

/** That run's group with this many of its 18 dead, the rest standing. */
export const groupWithDead = (dead: number) => {
  const standing = must(
    group.enemies.find(({ diedAt }) => diedAt === undefined),
    'The median run left some standing',
  );
  const enemies = group.enemies.map((_, index) =>
    index < dead ? { ...standing, diedAt: 1 } : standing,
  );
  return { ...group, enemies };
};
