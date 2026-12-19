import { must } from '@abacus/data/assert';

import type { FoeRecord, GroupRecord } from '@/timeline/groupRecord';
import type { Kept } from '@/timeline/record';
import { NO_STATUSES, type Stack } from '@/timeline/statuses';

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

/** An enemy of a group's statuses each time they changed: none once it has died. */
export const keptOn = (foe: FoeRecord): readonly Kept[] =>
  foe.statuses.map(({ at, statuses }) => ({ at, statuses, switches: NO_STATUSES }));

/**
 * The stacks on a group's target (BIBLE §18): each target's own while it was the target, so one that
 * landed on it before counts from when it became the target.
 */
export const targetLivesOf = ({ foes, targets }: GroupRecord, lasted: number) =>
  targets.flatMap(({ at, target }, index): readonly StackLife[] => {
    const until = targets[index + 1]?.at ?? lasted;
    const foe = must(foes[target], 'Each target has its record');
    return stackLivesOf(keptOn(foe), until)
      .filter((life) => life.until > at || life.t >= at)
      .map((life) => ({ ...life, t: Math.max(life.t, at) }));
  });
