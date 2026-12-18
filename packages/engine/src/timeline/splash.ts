import type { Point } from '@/group/formations';
import { blastRadius } from '@/resolve/factors/landingFactor';

import type { Placed } from './events';
import type { Explosion } from './explosion';
import type { Context, Fighting } from './fighting';
import { foeNow, foeOf } from './foes';
import type { Fight } from './pellet';
import { type Handled, type Pull, onBody, pulledOn } from './reached';
import type { Strike } from './strikes';

/** Where an explosion goes off: at the target, or as far short of it, toward the player, as it misses by. */
const centreOf = ({ x, y }: Point, missBy = 0): Point => {
  const away = Math.hypot(x, y);
  const share = away > 0 ? Math.max(away - missBy, 0) / away : 0;
  return { x: x * share, y: y * share };
};

/** An attack that explodes: it bursts on what it hits, and goes through none (BIBLE §18). */
export const isBurst = ({ built }: Strike) => built.attack.aoe !== undefined;

/** An explosion as it reaches another enemy: on its body, as far from where it went off as it stands. */
const reaching = (strike: Strike, fight: Fight, missBy: number): Strike => ({
  ...onBody(strike, fight),
  missBy,
});

/**
 * A pull's explosions reaching every other enemy alive within their radius of where they went off,
 * each at its own falloff, as a hit of its own on its own state (BIBLE §18, ABA-568).
 */
export const splashed = (context: Context, handled: Handled, burst: Pull): Handled => {
  const bursts = burst.strikes.filter(isBurst);
  if (bursts.length === 0) return handled;
  const centre = centreOf(foeOf(context, burst.enemy).place, bursts[0]?.missBy);
  return handled.state.foes.reduce((sofar, { diedAt }, enemy) => {
    if (enemy === burst.enemy || diedAt !== undefined) return sofar;
    const { fight, place } = foeOf(context, enemy);
    const away = Math.hypot(place.x - centre.x, place.y - centre.y);
    const within = bursts.filter(({ built }) => away <= blastRadius(built.stats));
    if (within.length === 0) return sofar;
    const strikes = within.map((strike) => reaching(strike, fight, away));
    const isQuiet = !within.some(({ built }) => built.assumptions.explosionHitsEach);
    return pulledOn(context, sofar, { ...burst, strikes, enemy, isQuiet });
  }, handled);
};

/**
 * A delayed explosion going off against its enemy as it is then, at the strikes its shot built
 * (ABA-412), and on the others within its radius: where its enemy has died, on them alone.
 */
export const onExplosion = (context: Context, state: Fighting, event: Placed<Explosion>) => {
  const isGone = foeNow(state, event.enemy).diedAt !== undefined;
  const handled = { state, next: [] };
  return splashed(context, isGone ? handled : pulledOn(context, handled, event), event);
};
