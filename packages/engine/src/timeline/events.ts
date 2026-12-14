import type { Source } from '@/build/types';

import type { Explosion } from './explosion';
import type { FuseEnd } from './fuse';
import type { PulseTick } from './pulse';
import type { ProcTick } from './ticking';

/**
 * What happens at a moment of a fight, in simulated seconds (BIBLE §9). Each ticket that needs a
 * new kind adds it here, with its place in `RANK`.
 */
export type TimelineEvent =
  /** The trigger fires a shot: 1, or in expected value a share of the last of a magazine. */
  | { readonly kind: 'fire'; readonly at: number; readonly weight: number }
  /** An explosion a shot set off goes off, a while after it (ABA-412). */
  | Explosion
  /** A DoT proc ticks, and its next tick, if it has one, comes after. */
  | ProcTick
  /** The stacks of a status that tick together tick on the enemy's pulse, a second on from the last. */
  | PulseTick
  /** A stack of a status that goes off, as Blast's do, goes off as it ends, if it hasn't yet. */
  | FuseEnd
  | { readonly kind: 'reloadStart'; readonly at: number }
  | { readonly kind: 'reloadEnd'; readonly at: number }
  /** An Incarnon gun swaps to its form, or back, which takes as long as a reload (BIBLE §14). */
  | { readonly kind: 'incarnonSwap'; readonly at: number }
  /** An enemy dies elsewhere in the fight, at the scenario's kill rate (BIBLE §13). */
  | { readonly kind: 'kill'; readonly at: number }
  /**
   * The player casts an ability: a module's, Resupply in place of a reload (ABA-388), or, without a
   * source, one at the scenario's cast rate (ABA-341).
   */
  | { readonly kind: 'cast'; readonly at: number; readonly source?: Source }
  /** Its health is gone: the fight ends, and nothing else at that moment happens. */
  | { readonly kind: 'enemyDeath'; readonly at: number };

export type EventKind = TimelineEvent['kind'];

/** A moment the fight marks but nothing in it handles: a kill elsewhere, or a cast (BIBLE §13). */
export const isMark = (
  event: TimelineEvent,
): event is Extract<TimelineEvent, { kind: 'kill' | 'cast' }> =>
  event.kind === 'kill' || event.kind === 'cast';

/** A shot that fires, or an explosion one set off going off. */
export type Shot = Extract<TimelineEvent, { kind: 'fire' | 'explosion' }>;

export const isShot = (event: TimelineEvent): event is Shot =>
  event.kind === 'fire' || event.kind === 'explosion';

/**
 * Events at the same moment go in this order: the enemy dies before anything else can happen to it,
 * a reload ends before the shot it lets fire, and the ticks of a moment come after its shots, so
 * they meet the procs the shots inflict: an Electricity proc's first tick meets the Viral of the
 * same hit (the wiki's Viral page). A fuse that runs out goes off before the shots of its moment,
 * whose stacks of its status would clear one that has just ended. A kill elsewhere, or a cast, counts
 * for the shots of its moment, an explosion going off among them. A swap to or from an Incarnon form
 * starts, as a reload does, after them all.
 */
export const RANK: Readonly<Record<EventKind, number>> = {
  enemyDeath: 0,
  reloadEnd: 1,
  kill: 2,
  cast: 2,
  fuseEnd: 3,
  fire: 4,
  explosion: 4,
  procTick: 5,
  pulseTick: 6,
  reloadStart: 7,
  incarnonSwap: 8,
};
