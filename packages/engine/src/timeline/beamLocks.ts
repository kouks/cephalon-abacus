import type { Point } from '@/group/formations';

import type { Context } from './fighting';
import { foeOf } from './foes';
import { type Handled, type Pull, inReach, onBody } from './reached';

const DEGREES = 180 / Math.PI;

/** Degrees between two places as the player sees them. */
const between = (one: Point, other: Point) =>
  Math.abs(Math.atan2(one.x * other.y - one.y * other.x, one.x * other.x + one.y * other.y)) *
  DEGREES;

/**
 * The beams a beam sends at more enemies than its target, each a pull of its own on the enemy's body
 * (BIBLE §18): the Boar's form fires "up to 3 beams that automatically target enemies within 10° of
 * the reticle" (its wiki page). They go to the nearest its aim, within its range, and not to one
 * that stands `behind` its target.
 * shortcut: the game keeps a lock until 50°, where each shot picks anew; keep them once it matters.
 */
export const lockedOn = (
  context: Context,
  { state }: Handled,
  { pull, behind }: { readonly pull: Pull; readonly behind: () => readonly number[] },
): readonly Pull[] => {
  const locks = pull.strikes[0]?.built.attack.beam?.locksOn;
  if (locks === undefined) return [];
  const aim = foeOf(context, pull.enemy).place;
  const past = [pull.enemy, ...behind()];
  const near = state.foes.flatMap(({ diedAt }, enemy) => {
    if (diedAt !== undefined || past.includes(enemy)) return [];
    const { fight, place } = foeOf(context, enemy);
    const further = Math.hypot(place.x, place.y) - Math.hypot(aim.x, aim.y);
    const strikes = pull.strikes
      .map((strike) => ({ ...onBody(strike, fight), distance: strike.distance + further }))
      .filter(inReach);
    const angle = between(aim, place);
    return angle <= locks.angle && strikes.length > 0 ? [{ ...pull, strikes, enemy, angle }] : [];
  });
  return near.sort((one, other) => one.angle - other.angle).slice(0, locks.targets);
};
