import type { Kept } from '@/timeline/record';
import type { Stack } from '@/timeline/statuses';

import type { StackLife } from './lifeTracking';
import { atMoment, livesTo, tracking } from './lifeTracking';

export type { StackLife } from './lifeTracking';

/** A switch earning stacks, or renewing them at the same count: its stacks after, and their end. */
export type Earned = {
  readonly key: string;
  readonly t: number;
  readonly stacks: number;
  /** When the last of its stacks ends. */
  readonly until: number;
};

const liveAt = (stacks: readonly Stack[], at: number) => stacks.filter(({ endsAt }) => endsAt > at);

const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0);

/**
 * Each moment a switch earned: where one of its stacks landed then. A moment can be kept more than
 * once, for each event in it, and its last holds what the switch came to.
 */
export const earnedOf = (kept: readonly Kept[], keys: readonly string[]): readonly Earned[] => {
  const earned = new Map<string, Earned>();
  for (const { at, switches } of kept) {
    for (const key of keys) {
      const live = liveAt(switches.get(key) ?? [], at);
      if (!live.some(({ landed }) => landed?.at === at)) continue;
      const stacks = sum(live.map(({ amount }) => amount));
      const until = Math.max(...live.map(({ endsAt }) => endsAt));
      earned.set(`${key}@${String(at)}`, { key, t: at, stacks, until });
    }
  }
  return [...earned.values()];
};

/**
 * Every stack of a status on the enemy, oldest first: it ends where its timer ran out, or where a
 * newer one pushed it past the most, or where the fight did. A refresh (Heat's) moves its end.
 */
export const stackLivesOf = (kept: readonly Kept[], lasted: number): readonly StackLife[] => {
  const tracked = tracking();
  for (const moment of kept) atMoment(tracked, moment);
  return livesTo(tracked, lasted);
};
