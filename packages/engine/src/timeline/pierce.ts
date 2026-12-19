import { BODY } from '@/group/formations';

import type { Context } from './fighting';
import { foeOf } from './foes';
import type { Fight } from './pellet';
import { type Handled, type Pull, inReach, onBody, pulledOn } from './reached';
import { lockedOn } from './beamLocks';
import { withinBeam } from './beamRadius';
import { burstsOnHit } from './splash';
import type { Strike } from './strikes';

/** Metres of punch-through an enemy's body takes: 0.5, or 0.6 without the rule (BIBLE §18). */
const thicknessOf = ({ built }: Strike) => (built.assumptions.bodyThickness ? BODY : 0.6);

/** How many enemies behind its target a strike goes on to: one for each body it passes. */
const passesOf = (strike: Strike) => {
  const { throughBodies } = strike.built.attack;
  if (throughBodies !== undefined) return throughBodies === 'all' ? Infinity : 0;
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
  burstsOnHit(pull.strikes)
    ? []
    : lineBehind(context, handled, pull.enemy).flatMap((behind, index) => {
        const passed = index + 1;
        const { fight } = foeOf(context, behind.enemy);
        const strikes = pull.strikes
          .filter((strike) => passesOf(strike) >= passed)
          .map((strike) => goingOn(strike, fight, { ...behind, passed }));
        return strikes.length === 0 ? [] : [{ ...pull, strikes, enemy: behind.enemy }];
      });

/** Those a shot goes through its enemy to, and those within a beam's radius of the last it hits. */
const hitsPast = (context: Context, handled: Handled, pull: Pull): readonly Pull[] => {
  const through = goneThrough(context, handled, pull);
  const hit = [pull, ...through.filter(({ strikes }) => strikes.some(inReach))];
  return [...through, ...withinBeam(context, handled, hit)];
};

/**
 * What a shot hits past its target, each a pull of its own: those it goes through to, those within a
 * beam's radius, and the enemies it sends beams of their own at, with what each of those hits past
 * its own (BIBLE §18).
 */
export const hitsBeyond = (context: Context, handled: Handled, pull: Pull): readonly Pull[] => {
  const behind = () => lineBehind(context, handled, pull.enemy).map(({ enemy }) => enemy);
  const locked = lockedOn(context, handled, { pull, behind });
  return [
    ...hitsPast(context, handled, pull),
    ...locked.flatMap((beam) => [beam, ...hitsPast(context, handled, beam)]),
  ];
};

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
