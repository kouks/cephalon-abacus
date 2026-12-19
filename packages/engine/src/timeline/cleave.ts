import type { Weapon } from '@abacus/data/schema/weapon';

import { modStat } from '@/build/stats/moddedStat';
import { factor } from '@/resolve/factors/factor';

import type { Context } from './fighting';
import { foeOf } from './foes';
import { type Handled, type Pull, onBody, pulledOn, shortOf } from './reached';
import type { Strike } from './strikes';

type Melee = NonNullable<Weapon['melee']>;

/** A swing of the weapon's own: a melee hit, not a shot, a throw or an explosion (BIBLE §18). */
const isSwing = ({ built: { attack } }: Strike) =>
  attack.shotType === 'hitscan' && attack.range === undefined;

/**
 * What follow-through leaves a swing on the enemy it reaches after `before` others: its share for
 * each, so 1, 0.6, 0.36 at 0.6; a slide keeps all of it (the wiki's Melee page).
 */
const shareAfter = (strike: Strike, followThrough: number, before: number) =>
  strike.built.attack.flags?.includes('slide') === true ? 1 : followThrough ** before;

/** A pull of strikes, and the melee weapon's range and follow-through where it is one. */
export type Swing = Pull & { readonly melee?: Melee | undefined };

type Reached = { readonly enemy: number; readonly away: number; readonly isAhead: boolean };

type Reaching = { readonly target: number; readonly range: number; readonly distance: number };

/**
 * The enemies alive within the swing's range of the player, nearest first, who stands its distance
 * short of the target, facing it, and whether each is ahead of the player or behind.
 */
const inReach = (context: Context, { state }: Handled, reaching: Reaching): Reached[] => {
  const place = foeOf(context, reaching.target).place;
  const player = shortOf(place, reaching.distance);
  const facing = { x: place.x - player.x, y: place.y - player.y };
  return state.foes
    .flatMap(({ diedAt }, enemy) => {
      if (enemy === reaching.target || diedAt !== undefined) return [];
      const { x, y } = foeOf(context, enemy).place;
      const away = Math.hypot(x - player.x, y - player.y);
      const isAhead = (x - player.x) * facing.x + (y - player.y) * facing.y >= 0;
      return away <= reaching.range ? [{ enemy, away, isAhead }] : [];
    })
    .sort((one, other) => one.away - other.away);
};

/** Those in its arc: in front of the player, or all around without the rule (T-137). */
const inArc = (reached: readonly Reached[], [first]: readonly Strike[]) =>
  reached.length === 0 || first?.built.assumptions.swingArc !== true
    ? reached
    : reached.filter(({ isAhead }) => isAhead);

/**
 * A swing reaching the enemies within the weapon's range of the player besides its target, nearest
 * first, each a hit of its own on its body for follow-through's share after those before it (BIBLE
 * §18, ABA-570). Range is the weapon's with the build's, Reach's among them.
 */
export const cleaved = (context: Context, handled: Handled, swing: Swing): Handled => {
  const swings = swing.strikes.filter(isSwing);
  const [first] = swings;
  if (swing.melee === undefined || first === undefined) return handled;
  const { followThrough } = swing.melee;
  const range = modStat(first.built.totals, swing.melee.range, ['range']).value;
  const reached = inReach(context, handled, {
    target: swing.enemy,
    range,
    distance: first.distance,
  });
  return inArc(reached, swings).reduce((sofar, { enemy }, index) => {
    const { fight } = foeOf(context, enemy);
    const strikes = swings.map((strike) => ({
      ...onBody(strike, fight),
      passed: factor('followThrough', shareAfter(strike, followThrough, index + 1)),
    }));
    return pulledOn(context, sofar, { ...swing, strikes, enemy });
  }, handled);
};
