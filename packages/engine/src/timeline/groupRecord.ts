import { must } from '@abacus/data/assert';

import type { LayersLeft } from '@/resolve/applyHit';

import type { TimelineEvent } from './events';
import type { Fighting } from './fighting';
import type { FoeNow } from './foe';
import type { Landed } from './onRecord';
import { markKept } from './overkill';
import { type LeftAt, sameLeft } from './record';
import type { Handler } from './run';
import type { Statuses } from './statuses';

/** What dealt an enemy's killing blow: a hit, or a status's tick (BIBLE §18). */
export type Blow = { readonly kind: 'hit' } | { readonly kind: 'tick'; readonly status: string };

/** What one enemy's layers lost, overkill out: while it was the target, and while another was. */
export type Taken = { asTarget: number; splash: number };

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

const lostIn = ({ before, now }: Change) => totalOf(before.enemy.left) - totalOf(now.enemy.left);

/** Keeps what an event changed of an enemy. */
const keep = (foe: FoeRecord, event: TimelineEvent, change: Change) => {
  const { before, now, isTarget } = change;
  const { at } = event;
  const { left, statuses } = now.enemy;
  if (!sameLeft(before.enemy.left, left)) {
    foe.layers.push({ at, left });
    // Shields a kill strips are no damage dealt (Jahu Canticle's, ABA-642).
    if (event.kind !== 'kill') {
      foe.taken[isTarget ? 'asTarget' : 'splash'] += lostIn(change);
      foe.last = blowOf(event);
    }
  }
  if (before.enemy.statuses !== statuses) foe.statuses.push({ at, statuses });
  if (before.diedAt === undefined && now.diedAt !== undefined) {
    foe.diedAt = now.diedAt;
    if (foe.last !== undefined) foe.killedBy = foe.last;
  }
};

/** A group fight's record from its start, with the enemy each hit and tick landed on, and its overkill. */
export const groupRecorderOf = (start: Fighting, landed: Landed) => {
  const foes: FoeRecord[] = start.foes.map(({ enemy }) => ({
    layers: [{ at: 0, left: enemy.left }],
    statuses: [{ at: 0, statuses: enemy.statuses }],
    taken: { asTarget: 0, splash: 0 },
  }));
  const targets: Targeted[] = [{ at: 0, target: start.target, readyAt: 0 }];
  const recording =
    (handle: Handler<Fighting>): Handler<Fighting> =>
    (state, event) => {
      const { hits, ticks } = landed;
      const since = { hits: hits.length, ticks: ticks.length };
      const handled = handle(state, event);
      const changes = handled.state.foes.map((now, index) => ({
        before: must(state.foes[index], 'The enemy was in the fight'),
        now,
        isTarget: index === state.target,
      }));
      changes.forEach((change, index) => {
        if (change.now !== change.before) keep(must(foes[index], 'Its record'), event, change);
      });
      markKept(landed, since, changes.map(lostIn));
      const { target, readyAt = event.at } = handled.state;
      if (target !== state.target) targets.push({ at: event.at, target, readyAt });
      return handled;
    };
  const record: GroupRecord = { foes, targets, hitsOn: landed.hitsOn, ticksOn: landed.ticksOn };
  return { record, recording };
};
