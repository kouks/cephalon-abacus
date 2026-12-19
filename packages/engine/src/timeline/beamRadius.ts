import type { Context } from './fighting';
import { foeOf } from './foes';
import { type Handled, type Pull, onBody } from './reached';
import type { Strike } from './strikes';

/** A beam's strike without the build's multishot, which doesn't reach its radius. */
const unmultiplied = (strike: Strike): Strike => {
  const { built } = strike;
  const multishot = { ...built.stats.multishot, value: built.attack.multishot };
  return { ...strike, built: { ...built, stats: { ...built.stats, multishot } } };
};

/**
 * The pulls of a beam on the enemies alive within its radius of the last one it hit, but for those
 * it hit itself (BIBLE §18): the Ignis Wraith's blast "appears at the last zone of impact", and the
 * Torid's form's "is not a separate damage instance from the beam", nor does multishot reach it
 * (their wiki pages).
 */
export const withinBeam = (
  context: Context,
  { state }: Handled,
  hits: readonly Pull[],
): readonly Pull[] => {
  const last = hits.at(-1);
  const radius = last?.strikes[0]?.built.stats.beamRadius?.value;
  if (last === undefined || radius === undefined) return [];
  const centre = foeOf(context, last.enemy).place;
  return state.foes.flatMap(({ diedAt }, enemy) => {
    if (diedAt !== undefined || hits.some((hit) => hit.enemy === enemy)) return [];
    const { fight, place } = foeOf(context, enemy);
    if (Math.hypot(place.x - centre.x, place.y - centre.y) > radius) return [];
    const strikes = last.strikes.map((strike) => onBody(unmultiplied(strike), fight));
    return [{ ...last, strikes, enemy }];
  });
};
