import { BODY } from '@/group/formations';

import type { Context } from './fighting';
import { foeOf } from './foes';
import type { Fight } from './pellet';
import { type Handled, type Pull, inReach, onBody, pulledOn } from './reached';
import { lockedOn, spentOn } from './locks';
import { withinBeam } from './beamRadius';
import { burstsOnHit } from './splash';
import type { Strike } from './strikes';

/** Metres of punch-through an enemy's body takes: 0.5, or 0.6 without the rule (BIBLE §18). */
const thicknessOf = ({ built }: Strike) => (built.assumptions.bodyThickness ? BODY : 0.6);

/** How many bodies a strike goes through, each to the enemy after it. */
const passesOf = (strike: Strike) => {
  const { throughBodies } = strike.built.attack;
  if (throughBodies !== undefined) return throughBodies === 'all' ? Infinity : 0;
  const metres = strike.built.stats.punchThrough.value;
  return metres > 0 ? Math.floor(metres / thicknessOf(strike) + 1e-9) : 0;
};

/** An enemy ahead of the player: how far past the target it stands, and how far off its line. */
type Ahead = { readonly enemy: number; readonly beyond: number; readonly off: number };

/** The enemies alive ahead of the player, the target among them, nearest first along its line. */
const lineOf = (context: Context, { state }: Handled, target: number): readonly Ahead[] => {
  const { x, y } = foeOf(context, target).place;
  const away = Math.hypot(x, y);
  return state.foes
    .flatMap(({ diedAt }, enemy) => {
      const place = foeOf(context, enemy).place;
      const along = (place.x * x + place.y * y) / away;
      const off = Math.abs(place.x * y - place.y * x) / away;
      return diedAt === undefined && along > 0 ? [{ enemy, beyond: along - away, off }] : [];
    })
    .sort((one, other) => one.beyond - other.beyond);
};

/** Whether a shot this wide, in metres, touches its body as it passes (ABA-597). */
const touchedBy =
  (width = 0) =>
  ({ off }: Ahead) =>
    off <= (BODY + width) / 2;

type Met = Ahead & { readonly passed: number };

/**
 * The enemies a strike hits on its way, the target among them, each with how many it went through
 * before: those in front of the target too, where it gets through them all, or else it starts at the
 * target, aimed past them.
 */
const metBy = (line: readonly Ahead[], strike: Strike, target: number): readonly Met[] => {
  const passes = passesOf(strike);
  const touched = line.filter(touchedBy(strike.built.attack.width));
  const inFront = touched.findIndex(({ enemy }) => enemy === target);
  return touched
    .slice(passes >= inFront ? 0 : inFront)
    .slice(0, passes + 1)
    .map((each, passed) => ({ ...each, passed }));
};

/**
 * A strike going on to another enemy, `passed` bodies in and `beyond` the target.
 * shortcut: the target keeps what `rangePerEnemy` takes for those in front of it; its own hit lands
 * before the line is known.
 */
const goingOn = (strike: Strike, fight: Fight, { passed, beyond }: Met): Strike => ({
  ...onBody(strike, fight),
  distance: strike.distance + beyond + passed * (strike.built.attack.rangePerEnemy ?? 0),
});

/** The pulls of a shot on each enemy its strikes go through, its target's own among them, in order. */
const goneThrough = (context: Context, handled: Handled, pull: Pull): readonly Pull[] => {
  if (burstsOnHit(pull.strikes)) return [pull];
  const line = lineOf(context, handled, pull.enemy);
  const ways = pull.strikes.map((strike) => ({ strike, met: metBy(line, strike, pull.enemy) }));
  return line.flatMap(({ enemy }) => {
    if (enemy === pull.enemy) return [pull];
    const { fight } = foeOf(context, enemy);
    const strikes = ways.flatMap(({ strike, met }) => {
      const here = met.find((each) => each.enemy === enemy);
      return here === undefined ? [] : [goingOn(strike, fight, here)];
    });
    return strikes.length === 0 ? [] : [{ ...pull, strikes, enemy }];
  });
};

/** Those a shot goes through besides its target, and those within a beam's radius of the last it hits. */
const hitsPast = (context: Context, handled: Handled, pull: Pull): readonly Pull[] => {
  const through = goneThrough(context, handled, pull);
  const hit = through.filter(({ strikes }) => strikes.some(inReach));
  return [...through.filter((each) => each !== pull), ...withinBeam(context, handled, hit)];
};

/** The enemies a shot sends shots or beams of their own at, but for those it goes through. */
const lockedFrom = (context: Context, handled: Handled, pull: Pull) => {
  const behind = () =>
    lineOf(context, handled, pull.enemy)
      .filter((each) => each.beyond > 0 && touchedBy()(each))
      .map(({ enemy }) => enemy);
  return lockedOn(context, handled, { pull, behind });
};

/**
 * What a shot hits past its target, each a pull of its own: those it goes through to, those within a
 * beam's radius, and the enemies it sends shots or beams of their own at, with what each of those hits past
 * its own (BIBLE §18).
 */
export const hitsBeyond = (context: Context, handled: Handled, pull: Pull): readonly Pull[] => {
  const locked = lockedFrom(context, handled, pull);
  return [
    ...hitsPast(context, handled, pull),
    ...locked.flatMap((beam) => [beam, ...hitsPast(context, handled, beam)]),
  ];
};

/**
 * A pull's shots going through the enemies their width touches on the target's line, nearest first,
 * as far as their punch-through lasts, each a hit of its own at its own distance (BIBLE §18,
 * ABA-569, ABA-597). A shot that explodes bursts on the target instead.
 */
export const pierced = (context: Context, handled: Handled, pull: Pull): Handled =>
  hitsBeyond(context, handled, pull).reduce(
    (sofar, beyond) => pulledOn(context, sofar, beyond),
    spentOn(handled, { pull, locked: lockedFrom(context, handled, pull).length }),
  );
