import type { BuiltAttack } from '@/build/buildAttack';
import type { Source } from '@/build/types';

import type { Bursts } from './burst';
import type { Cloud } from './cloud';
import type { Explosion } from './explosion';
import type { FuseEnd } from './fuse';
import type { PulseTick } from './pulse';
import type { ProcTick } from './ticking';

/** Its health is gone: nothing else happens to it, and the fight ends once every enemy's is. */
export type EnemyDeath = {
  readonly kind: 'enemyDeath';
  readonly at: number;
  /** The attack that killed it, itself or by a status. Absent: a part of its own blew it up (§11). */
  readonly by?: BuiltAttack;
};

/**
 * What happens to one enemy of the fight: an explosion a shot set off going off (ABA-412), a DoT
 * proc's tick, the pulse of a status whose stacks tick together, a stack's fuse running out, its
 * stacks that went off together bursting on the others (BIBLE §18), its death, and the cloud it leaves.
 */
export type OnOne = Explosion | ProcTick | PulseTick | FuseEnd | Bursts | EnemyDeath | Cloud;

/** What happens to one enemy, and which: its place among the fight's enemies (BIBLE §18). */
export type Placed<Event extends OnOne = OnOne> = Event & { readonly enemy: number };

/** What happens to an enemy, said of the one it happens to. */
export const placedOn = (enemy: number, events: readonly OnOne[]): readonly Placed[] =>
  events.map((event) => ({ ...event, enemy }));

/**
 * What happens at a moment of a fight, in simulated seconds (BIBLE §9). Each ticket that needs a
 * new kind adds it here, with its place in `RANK`.
 */
export type TimelineEvent =
  /** The trigger fires a shot: 1, or in expected value a share of the last of a magazine. */
  | { readonly kind: 'fire'; readonly at: number; readonly weight: number }
  | Placed
  | { readonly kind: 'reloadStart'; readonly at: number }
  /** `share`: how much of a reload it was, in expected value, where refills put it off (ABA-559). */
  | { readonly kind: 'reloadEnd'; readonly at: number; readonly share?: number }
  /** An Incarnon gun swaps to its form, or back, which takes as long as a reload (BIBLE §14). */
  | { readonly kind: 'incarnonSwap'; readonly at: number }
  /**
   * An enemy dies elsewhere in the fight, at the scenario's kill rate (BIBLE §13), or, in a group,
   * one of its enemies dies (BIBLE §18).
   */
  | { readonly kind: 'kill'; readonly at: number }
  /**
   * The player casts an ability: a module's, Resupply in place of a reload (ABA-388), or, without a
   * source, one at the scenario's cast rate (ABA-341).
   */
  | { readonly kind: 'cast'; readonly at: number; readonly source?: Source };

export type EventKind = TimelineEvent['kind'];

/** A moment the fight marks but nothing in it handles: a kill elsewhere, or a cast (BIBLE §13). */
export const isMark = (
  event: TimelineEvent,
): event is Extract<TimelineEvent, { kind: 'kill' | 'cast' }> =>
  event.kind === 'kill' || event.kind === 'cast';

/** A shot that fires, or an explosion one set off going off. */
export type Shot = Extract<TimelineEvent, { kind: 'fire' }> | Placed<Explosion>;

export const isShot = (event: TimelineEvent): event is Shot =>
  event.kind === 'fire' || event.kind === 'explosion';

/**
 * Events at the same moment go in this order: the enemy dies before anything else can happen to it,
 * a reload ends before the shot it lets fire, and the ticks of a moment come after its shots, so
 * they meet the procs the shots inflict: an Electricity proc's first tick meets the Viral of the
 * same hit (the wiki's Viral page). A fuse that runs out goes off before the shots of its moment,
 * whose stacks of its status would clear one that has just ended; stacks that went off together burst
 * on the others with it. A kill elsewhere, or a cast, counts
 * for the shots of its moment, an explosion going off among them. A swap to or from an Incarnon form
 * starts, as a reload does, after them all.
 */
export const RANK: Readonly<Record<EventKind, number>> = {
  enemyDeath: 0,
  reloadEnd: 1,
  kill: 2,
  cast: 2,
  fuseEnd: 3,
  burst: 3,
  fire: 4,
  explosion: 4,
  cloud: 4,
  procTick: 5,
  pulseTick: 6,
  reloadStart: 7,
  incarnonSwap: 8,
};
