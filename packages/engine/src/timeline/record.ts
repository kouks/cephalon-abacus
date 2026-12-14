import type { LayersLeft } from '@/resolve/applyHit';

import type { TimelineEvent } from './events';
import type { Fighting } from './fighting';
import type { Handler } from './run';
import type { Statuses } from './statuses';
import { NO_STATUSES } from './statuses';

/** The enemy's statuses and the build's switches from a time on, until the next change. */
export type Kept = {
  readonly at: number;
  readonly statuses: Statuses;
  readonly switches: Statuses;
};

/** What the enemy's layers had left from a time on. */
export type LeftAt = { readonly at: number; readonly left: LayersLeft };

/** The events a timeline marks that the fight's state doesn't keep. */
export type Happened = Extract<
  TimelineEvent,
  { kind: 'reloadStart' | 'reloadEnd' | 'kill' | 'cast' }
>;

/** What changed over a fight, each time it did (BIBLE §9). */
export type Recorded = {
  readonly kept: readonly Kept[];
  readonly layers: readonly LeftAt[];
  readonly happened: readonly Happened[];
};

const keptOf = ({ enemy, switches = NO_STATUSES }: Fighting, at: number): Kept => ({
  at,
  statuses: enemy.statuses,
  switches,
});

const HAPPENED: ReadonlySet<TimelineEvent['kind']> = new Set([
  'reloadStart',
  'reloadEnd',
  'kill',
  'cast',
]);

const isHappened = (event: TimelineEvent): event is Happened => HAPPENED.has(event.kind);

const sameLeft = (one: LayersLeft, other: LayersLeft) =>
  one.health === other.health && one.shield === other.shield && one.overguard === other.overguard;

/**
 * A fight's record from its start, and each event's handler, recording what changed after it. The
 * statuses and switches are replaced, never changed, so a new one is a new map.
 */
export const recorderOf = (start: Fighting) => {
  const kept = [keptOf(start, 0)];
  const layers = [{ at: 0, left: start.enemy.left }];
  const happened: Happened[] = [];
  const recording =
    (handle: Handler<Fighting>): Handler<Fighting> =>
    (state, event) => {
      const handled = handle(state, event);
      const now = keptOf(handled.state, event.at);
      const last = kept.at(-1);
      if (last?.statuses !== now.statuses || last.switches !== now.switches) kept.push(now);
      const { left } = handled.state.enemy;
      if (!sameLeft(layers.at(-1)?.left ?? left, left)) layers.push({ at: event.at, left });
      if (isHappened(event)) happened.push(event);
      return handled;
    };
  const recorded: Recorded = { kept, layers, happened };
  return { recorded, recording };
};
