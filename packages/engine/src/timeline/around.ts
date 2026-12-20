import { deathOf } from './enemyState';
import { placedOn } from './events';
import type { Context, Fighting } from './fighting';
import { foeNow, foeOf, withFoe } from './foes';
import { landTick } from './landTick';
import { recordOn } from './onRecord';
import { pulsesStarted } from './pulse';
import type { Handled } from './reached';
import type { Ticking } from './ticking';

type Around = { readonly from: number; readonly reach: number };

/** The other enemies alive within some metres of one, by their place among the fight's (BIBLE §18). */
export const aroundOf = (context: Context, state: Fighting, { from, reach }: Around) => {
  const centre = foeOf(context, from).place;
  return state.foes.flatMap(({ diedAt }, enemy) => {
    if (enemy === from || diedAt !== undefined) return [];
    const { place } = foeOf(context, enemy);
    return Math.hypot(place.x - centre.x, place.y - centre.y) <= reach ? [enemy] : [];
  });
};

type Ticked = { readonly at: number; readonly proc: Ticking; readonly enemy: number };

/** A tick on an enemy as it is then, and what follows: its death, and the pulses it started. */
export const tickedOn = (
  context: Context,
  { state, next }: Handled,
  { at, proc, enemy }: Ticked,
) => {
  const now = foeNow(state, enemy);
  const after = landTick({ ...now.enemy, at }, proc, foeOf(context, enemy).fight);
  recordOn(context, enemy, { ticks: after.ticks });
  const started = pulsesStarted(after.state, now.pulsing);
  return {
    state: withFoe(state, enemy, { enemy: after.state, pulsing: started.pulsing }),
    next: [...next, ...placedOn(enemy, [...deathOf(after.state, at, proc.built), ...started.next])],
  };
};
