import { BODY } from '@/group/formations';

import type { Context } from './fighting';
import { foeOf } from './foes';
import type { Fight } from './pellet';
import { type Handled, type Pull, onBody, pulledOn } from './reached';
import { beamRadiusOf, withinBeam } from './beamRadius';
import { isBurst } from './splash';
import type { Strike } from './strikes';

/** Metres of punch-through an enemy's body takes: 0.5, or 0.6 without the rule (BIBLE §18). */
const thicknessOf = ({ built }: Strike) => (built.assumptions.bodyThickness ? BODY : 0.6);

/** How many enemies behind its target a strike goes on to: one for each body it passes. */
const passesOf = (strike: Strike) => {
  const metres = strike.built.stats.punchThrough.value;
  return metres > 0 ? Math.floor(metres / thicknessOf(strike) + 1e-9) : 0;
};

type Behind = { readonly enemy: number; readonly beyond: number };

/**
 * The enemies alive whose bodies lie on the line from the player through the target, behind it,
 * nearest first, each with how far past the target it stands.
 */
const lineBehind = (context: Context, { state }: Handled, target: number): Behind[] => {
  const { x, y } = foeOf(context, target).place;
  const away = Math.hypot(x, y);
  return state.foes
    .flatMap(({ diedAt }, enemy) => {
      if (enemy === target || diedAt !== undefined) return [];
      const place = foeOf(context, enemy).place;
      const along = (place.x * x + place.y * y) / away;
      const off = Math.abs(place.x * y - place.y * x) / away;
      return along > away && off <= BODY / 2 ? [{ enemy, beyond: along - away }] : [];
    })
    .sort((one, other) => one.beyond - other.beyond);
};

/** A strike going on to the enemy behind its target that is `passed` bodies in, `beyond` past it. */
const goingOn = (
  strike: Strike,
  fight: Fight,
  { passed, beyond }: Behind & { passed: number },
) => ({
  ...onBody(strike, fight),
  distance: strike.distance + beyond + passed * (strike.built.attack.rangePerEnemy ?? 0),
});

/** The pulls a shot's strikes go on to behind the target, nearest first, while punch-through lasts. */
const goneThrough = (context: Context, handled: Handled, pull: Pull): readonly Pull[] =>
  pull.strikes.some(isBurst)
    ? []
    : lineBehind(context, handled, pull.enemy).flatMap((behind, index) => {
        const passed = index + 1;
        const { fight } = foeOf(context, behind.enemy);
        const strikes = pull.strikes
          .filter((strike) => passesOf(strike) >= passed)
          .map((strike) => goingOn(strike, fight, { ...behind, passed }));
        return strikes.length === 0 ? [] : [{ ...pull, strikes, enemy: behind.enemy }];
      });

/**
 * What a shot hits past its target, each a pull of its own: those it goes through to, or those
 * within a beam's radius, which goes through no one (BIBLE §18).
 */
export const hitsBeyond = (context: Context, handled: Handled, pull: Pull): readonly Pull[] =>
  beamRadiusOf(pull) === undefined
    ? goneThrough(context, handled, pull)
    : withinBeam(context, handled, pull);

/**
 * A pull's shots going on through the target to the enemies behind it on its line, nearest first,
 * as far as their punch-through lasts, each a hit of its own at its own distance (BIBLE §18,
 * ABA-569). A shot that explodes bursts on the target instead.
 */
export const pierced = (context: Context, handled: Handled, pull: Pull): Handled =>
  hitsBeyond(context, handled, pull).reduce(
    (sofar, beyond) => pulledOn(context, sofar, beyond),
    handled,
  );
