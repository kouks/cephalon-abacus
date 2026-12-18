import type { Target } from '@/resolve/target';

import { deathOf } from './enemyState';
import type { EnemyDeath, Placed } from './events';
import { placedOn } from './events';
import type { Context, Fighting } from './fighting';
import { foeNow, foeOf, onDeath, withFoe } from './foes';
import { type Burst, burstsOf } from './fuse';
import { landTick } from './landTick';
import { recordOn } from './onRecord';
import { oneTickOf, pulsesStarted } from './pulse';
import type { Handled } from './reached';
import type { Ticking } from './ticking';

/** A burst as it reaches another enemy: one tick of all its stacks, at the fuse's burst share. */
const burstTick = ({ status, stacks }: Burst, target: Target): Ticking | undefined => {
  const rule = stacks[0]?.dot.built.dots.get(status);
  const fuse = rule?.fuse;
  if (rule === undefined || fuse === undefined) return undefined;
  return oneTickOf(stacks, { dot: { ...rule, coefficient: fuse.burst }, target });
};

const reachOf = ({ status, stacks }: Burst) =>
  stacks[0]?.dot.built.dots.get(status)?.fuse?.reach ?? 0;

type Ticked = { readonly at: number; readonly proc: Ticking; readonly enemy: number };

/** A tick on an enemy as it is then, and what follows: its death, and the pulses it started. */
const tickedOn = (context: Context, { state, next }: Handled, { at, proc, enemy }: Ticked) => {
  const now = foeNow(state, enemy);
  const after = landTick({ ...now.enemy, at }, proc, foeOf(context, enemy).fight);
  recordOn(context, enemy, { ticks: after.ticks });
  const started = pulsesStarted(after.state, now.pulsing);
  return {
    state: withFoe(state, enemy, { enemy: after.state, pulsing: started.pulsing }),
    next: [...next, ...placedOn(enemy, [...deathOf(after.state, at), ...started.next])],
  };
};

/** Stacks that went off together on an enemy bursting on those around it (BIBLE §8, §18). */
export type Bursts = { readonly kind: 'burst'; readonly at: number; readonly burst: Burst };

/** A burst for each status whose stacks went off together, in a fight with others to reach. */
export const burstsAt = (context: Context, bursts: readonly Burst[], at: number): Bursts[] =>
  context.foes.length > 1 ? bursts.map((burst) => ({ kind: 'burst', at, burst })) : [];

/**
 * Stacks that went off together on an enemy reaching every other enemy alive within the fuse's reach
 * of it, as one tick of them all with no falloff, which the enemy itself doesn't take: Blast's 300%
 * of each stack's seed in 5 m (the wiki's Blast page, T-58; BIBLE §8, §18).
 */
export const onBurst = (context: Context, state: Fighting, event: Placed<Bursts>): Handled => {
  const { enemy: from, burst, at } = event;
  const centre = foeOf(context, from).place;
  return state.foes.reduce<Handled>(
    (sofar, { diedAt }, enemy) => {
      if (enemy === from || diedAt !== undefined) return sofar;
      const { place, fight } = foeOf(context, enemy);
      if (Math.hypot(place.x - centre.x, place.y - centre.y) > reachOf(burst)) return sofar;
      const proc = burstTick(burst, fight.target);
      return proc === undefined ? sofar : tickedOn(context, sofar, { at, proc, enemy });
    },
    { state, next: [] },
  );
};

/** An enemy's death, and the stacks on it that go off as it dies, bursting on the others (BIBLE §8). */
export const onDying = (context: Context, state: Fighting, event: Placed<EnemyDeath>) => {
  const died = onDeath(context, state, event);
  if (died.isOver === true) return died;
  const { at, enemy } = event;
  const bursts = burstsAt(context, burstsOf({ ...foeNow(state, enemy).enemy, at }), at);
  return { ...died, next: [...died.next, ...placedOn(enemy, bursts)] };
};
