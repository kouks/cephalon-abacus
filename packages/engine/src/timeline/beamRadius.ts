import type { Context } from './fighting';
import { foeOf } from './foes';
import { type Handled, type Pull, onBody } from './reached';
import type { Strike } from './strikes';

/** Metres around its target a pull's beam strikes too. Absent: it has none, or is no beam. */
export const beamRadiusOf = ({ strikes }: Pull) => strikes[0]?.built.attack.beam?.radius;

/** A beam's strike without the build's multishot, which doesn't reach its radius. */
const unmultiplied = (strike: Strike): Strike => {
  const { built } = strike;
  const multishot = { ...built.stats.multishot, value: built.attack.multishot };
  return { ...strike, built: { ...built, stats: { ...built.stats, multishot } } };
};

/**
 * The pulls of a beam on the enemies alive within its radius of its target (BIBLE §18): the Torid's
 * form "will chain independently to 5 additional enemies starting from each target hit by the
 * initial damage radius", which is "not benefiting from multishot" (its wiki page).
 */
export const withinBeam = (context: Context, { state }: Handled, pull: Pull): readonly Pull[] => {
  const centre = foeOf(context, pull.enemy).place;
  const radius = beamRadiusOf(pull) ?? 0;
  return state.foes.flatMap(({ diedAt }, enemy) => {
    if (enemy === pull.enemy || diedAt !== undefined) return [];
    const { fight, place } = foeOf(context, enemy);
    if (Math.hypot(place.x - centre.x, place.y - centre.y) > radius) return [];
    const strikes = pull.strikes.map((strike) => onBody(unmultiplied(strike), fight));
    return [{ ...pull, strikes, enemy }];
  });
};
