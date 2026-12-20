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
 * The shots or beams a shot sends at more enemies than its target, each a pull of its own on the
 * enemy's body (BIBLE §18): the Boar's form fires "up to 3 beams that automatically target enemies
 * within 10° of the reticle", and the Tenet Diplos locks onto "up to 8 enemies within 60 meters"
 * (their wiki pages). They go to the nearest its aim, within its range and angle, and not to one
 * that stands `behind` its target.
 * shortcut: the game keeps a lock until 50°, where each shot picks anew; keep them once it matters.
 */
export const lockedOn = (
  context: Context,
  { state }: Handled,
  { pull, behind }: { readonly pull: Pull; readonly behind: () => readonly number[] },
): readonly Pull[] => {
  const locks = pull.strikes[0]?.built.attack.locksOn;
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
    return angle <= (locks.angle ?? 180) && strikes.length > 0
      ? [{ ...pull, strikes, enemy, angle }]
      : [];
  });
  return near.sort((one, other) => one.angle - other.angle).slice(0, locks.targets);
};

/**
 * The shot's ammo again for each enemy a lock that `spends` sends it at besides its target: the
 * Tenet Diplos's "4 ammo (2 per pistol) per target" (its page, ABA-644). The magazine runs out
 * after the shot, which then reloads.
 * shortcut: it locks on as many as there are, though the rounds left may pay for fewer.
 */
export const spentOn = (handled: Handled, { pull, locked }: { pull: Pull; locked: number }) => {
  if (locked === 0 || pull.strikes[0]?.built.attack.locksOn?.spends !== true) return handled;
  const { cycle } = handled.state;
  const left = Math.max(cycle.left - pull.weight * locked, 0);
  return { ...handled, state: { ...handled.state, cycle: { ...cycle, left } } };
};
