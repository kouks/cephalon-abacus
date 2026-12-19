import type { Point } from '@/group/formations';
import { blastRadius } from '@/resolve/factors/landingFactor';
import { bodyOf } from '@/resolve/target';

import type { Placed } from './events';
import type { Explosion } from './explosion';
import type { Context, Fighting } from './fighting';
import type { Foe } from './foe';
import { foeNow, foeOf } from './foes';
import { type Handled, type Pull, pulledOn, shortOf } from './reached';
import { landingsOf, type Strike } from './strikes';

/**
 * An attack that explodes: it bursts on what it hits, and goes through none (BIBLE §18). Not one that
 * never goes off: a glaive's bounce explosion without Volatile Rebound, at a multishot of 0.
 */
export const isBurst = ({ built }: Strike) =>
  built.attack.aoe !== undefined && built.stats.multishot.value > 0;

const isThrow = ({ built }: Strike) => built.attack.bounces !== undefined;

const isBounce = ({ built }: Strike) => built.attack.flags?.includes('bounce') === true;

/**
 * Whether a pull's explosion goes off on the first enemy it meets, so it goes through none. Of a
 * throw's only its bounce explosion does, as the Volatile mods' "disables punch through" says: its
 * recall explosion goes off where the player calls it back (BIBLE §18, ABA-596).
 */
export const burstsOnHit = (strikes: readonly Strike[]): boolean =>
  strikes.filter(isBurst).some((burst) => isBounce(burst) || !strikes.some(isThrow));

/**
 * An explosion as it reaches another enemy: on its body, as far from where it went off as it stands,
 * which is at the target, or as far short of it, toward the player, as a shot misses by.
 */
const reaching = (strike: Strike, { fight, place }: Foe, target: Point): Strike => ({
  ...strike,
  parts: [...landingsOf(strike)].flatMap(([short, share]) => {
    if (!Number.isFinite(short)) return [];
    const centre = shortOf(target, short);
    const missBy = Math.hypot(place.x - centre.x, place.y - centre.y);
    const { built } = strike;
    const part = bodyOf(fight.target);
    return missBy <= blastRadius(built.stats) ? [{ part, share, missBy, built }] : [];
  }),
});

/**
 * A pull's explosions reaching every other enemy alive within their radius of where they went off,
 * each at its own falloff, as a hit of its own on its own state (BIBLE §18, ABA-568).
 */
export const splashed = (context: Context, handled: Handled, burst: Pull): Handled => {
  const bursts = burst.strikes.filter(isBurst);
  if (bursts.length === 0) return handled;
  const { place } = foeOf(context, burst.enemy);
  return handled.state.foes.reduce((sofar, { diedAt }, enemy) => {
    if (enemy === burst.enemy || diedAt !== undefined) return sofar;
    const foe = foeOf(context, enemy);
    const strikes = bursts
      .map((strike) => reaching(strike, foe, place))
      .filter(({ parts }) => parts.length > 0);
    if (strikes.length === 0) return sofar;
    const isQuiet = !strikes.some(({ built }) => built.assumptions.explosionHitsEach);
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
