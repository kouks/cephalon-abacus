import { must } from '@abacus/data/assert';

import type { LayersLeft } from '@/resolve/applyHit';

import type { TimelineEvent } from './events';
import type { Fighting } from './fighting';
import type { FoeNow } from './foe';
import type { Landed as Landing } from './onRecord';
import { type LeftAt, sameLeft } from './record';
import type { Handler } from './run';
import type { Statuses } from './statuses';

/** What dealt an enemy's killing blow: a hit, or a status's tick (BIBLE §18). */
export type Blow = { readonly kind: 'hit' } | { readonly kind: 'tick'; readonly status: string };

/** What one enemy's layers lost, overkill out: to hits and to ticks, and of both, as another was the target. */
export type Taken = { hit: number; tick: number; splash: number };

/** One enemy over a group fight: its layers and statuses each time they changed, and its death. */
export type FoeRecord = {
  readonly layers: LeftAt[];
  readonly statuses: { readonly at: number; readonly statuses: Statuses }[];
  readonly taken: Taken;
  diedAt?: number;
  killedBy?: Blow;
  /** The last blow that took from its layers. */
  last?: Blow;
};

/** A target from when it was, and when the weapon was ready to fire at it: the retarget time later. */
export type Targeted = { readonly at: number; readonly target: number; readonly readyAt: number };

/** A group fight's record (BIBLE §18): each enemy's, each target, and whom each hit and tick landed on. */
export type GroupRecord = {
  readonly foes: readonly FoeRecord[];
  readonly targets: readonly Targeted[];
  readonly hitsOn: readonly number[];
  readonly ticksOn: readonly number[];
};

const blowOf = (event: TimelineEvent): Blow => {
  if (event.kind === 'procTick') return { kind: 'tick', status: event.proc.dot.status };
  if (event.kind === 'pulseTick' || event.kind === 'fuseEnd')
    return { kind: 'tick', status: event.status };
  if (event.kind === 'burst') return { kind: 'tick', status: event.burst.status };
  return { kind: 'hit' };
};

const totalOf = ({ overguard, shield, health }: LayersLeft) => overguard + shield + health;

type Change = { readonly before: FoeNow; readonly now: FoeNow; readonly isTarget: boolean };

const kept = (foe: FoeRecord, event: TimelineEvent, { before, now, isTarget }: Change) => {
  const { at } = event;
  const { left, statuses } = now.enemy;
  if (!sameLeft(before.enemy.left, left)) {
    const blow = blowOf(event);
    const lost = totalOf(before.enemy.left) - totalOf(left);
    foe.taken[blow.kind] += lost;
    if (!isTarget) foe.taken.splash += lost;
    foe.layers.push({ at, left });
    foe.last = blow;
  }
  if (before.enemy.statuses !== statuses) foe.statuses.push({ at, statuses });
  if (before.diedAt === undefined && now.diedAt !== undefined) {
    foe.diedAt = now.diedAt;
    if (foe.last !== undefined) foe.killedBy = foe.last;
  }
};

type Landed = Pick<Landing, 'hitsOn' | 'ticksOn'>;

/** A group fight's record from its start, with the enemy each hit and tick landed on. */
export const groupRecorderOf = (start: Fighting, { hitsOn, ticksOn }: Landed) => {
  const foes: FoeRecord[] = start.foes.map(({ enemy }) => ({
    layers: [{ at: 0, left: enemy.left }],
    statuses: [{ at: 0, statuses: enemy.statuses }],
    taken: { hit: 0, tick: 0, splash: 0 },
  }));
  const targets: Targeted[] = [{ at: 0, target: start.target, readyAt: 0 }];
  const recording =
    (handle: Handler<Fighting>): Handler<Fighting> =>
    (state, event) => {
      const handled = handle(state, event);
      handled.state.foes.forEach((now, index) => {
        const before = must(state.foes[index], 'The enemy was in the fight');
        const isTarget = index === state.target;
        if (now !== before) kept(must(foes[index], 'Its record'), event, { before, now, isTarget });
      });
      const { target, readyAt = event.at } = handled.state;
      if (target !== state.target) targets.push({ at: event.at, target, readyAt });
      return handled;
    };
  const record: GroupRecord = { foes, targets, hitsOn, ticksOn };
  return { record, recording };
};
