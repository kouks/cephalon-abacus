import type { EnemyState } from './enemyState';
import type { Explosion } from './explosion';
import { deathOf } from './enemyState';
import type { Context, Fighting } from './fighting';
import { fusesLit } from './fuse';
import { selfDestructOf } from './parts';
import { pulsesStarted } from './pulse';
import { firstTicks } from './ticking';
import { type Pulled, pullTrigger } from './trigger';

type Landing = { readonly before: EnemyState; readonly pulled: Pulled; readonly at: number };

/**
 * A pull's hits and ticks on the fight's record, and what follows from the enemy they left (BIBLE
 * §8, §11): their procs' ticks, the pulses and fuses of its statuses, and its death, now or once a
 * part they broke blows up.
 */
export const landed = (context: Context, state: Fighting, { before, pulled, at }: Landing) => {
  context.hits.push(...pulled.hits.map((hit) => ({ ...hit, at })));
  context.ticks.push(...pulled.ticks);
  const { target } = context.fight;
  const started = pulsesStarted(pulled.state, state.pulsing);
  return {
    state: { ...state, enemy: pulled.state, pulsing: started.pulsing },
    next: [
      ...deathOf(pulled.state, at),
      ...selfDestructOf(before.parts, pulled.state.parts, { target, at }),
      ...pulled.hits.flatMap((hit) => firstTicks(hit, { at, target })),
      ...started.next,
      ...fusesLit(pulled.state),
    ],
  };
};

/** A delayed explosion going off against the enemy as it is then, at the strikes its shot built (ABA-412). */
export const onExplosion = (context: Context, state: Fighting, event: Explosion) => {
  const { at, weight, strikes, firstPellet, firedAt } = event;
  const before = { ...state.enemy, at };
  const pulled = pullTrigger(before, { strikes, weight, firstPellet }, context.fight);
  const hits = pulled.hits.map((hit) => ({
    ...hit,
    hit: { ...hit.hit, trace: { ...hit.hit.trace, firedAt } },
  }));
  return landed(context, state, { before, pulled: { ...pulled, hits }, at });
};
