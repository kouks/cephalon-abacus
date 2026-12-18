import type { EnemyState } from './enemyState';
import type { Placed } from './events';
import { placedOn } from './events';
import type { Explosion } from './explosion';
import { deathOf } from './enemyState';
import type { Context, Fighting } from './fighting';
import { foeNow, foeOf, withFoe } from './foes';
import { fusesLit } from './fuse';
import { selfDestructOf } from './parts';
import { pulsesStarted } from './pulse';
import { firstTicks } from './ticking';
import { type Pulled, pullTrigger } from './trigger';

type Landing = {
  readonly before: EnemyState;
  readonly pulled: Pulled;
  readonly at: number;
  /** The enemy the pull struck, by its place among the fight's. */
  readonly enemy: number;
};

/**
 * A pull's hits and ticks on the fight's record, and what follows from the enemy they left (BIBLE
 * §8, §11): their procs' ticks, the pulses and fuses of its statuses, and its death, now or once a
 * part they broke blows up.
 */
export const landed = (context: Context, state: Fighting, landing: Landing) => {
  const { before, pulled, at, enemy } = landing;
  context.hits.push(...pulled.hits.map((hit) => ({ ...hit, at })));
  context.ticks.push(...pulled.ticks);
  const { target } = foeOf(context, enemy).fight;
  const started = pulsesStarted(pulled.state, foeNow(state, enemy).pulsing);
  return {
    state: withFoe(state, enemy, { enemy: pulled.state, pulsing: started.pulsing }),
    next: placedOn(enemy, [
      ...deathOf(pulled.state, at),
      ...selfDestructOf(before.parts, pulled.state.parts, { target, at }),
      ...pulled.hits.flatMap((hit) => firstTicks(hit, { at, target })),
      ...started.next,
      ...fusesLit(pulled.state),
    ]),
  };
};

/** A delayed explosion going off against its enemy as it is then, at the strikes its shot built (ABA-412). */
export const onExplosion = (context: Context, state: Fighting, event: Placed<Explosion>) => {
  const { at, weight, strikes, firstPellet, firedAt, enemy } = event;
  const before = { ...foeNow(state, enemy).enemy, at };
  const { fight } = foeOf(context, enemy);
  const pulled = pullTrigger(before, { strikes, weight, firstPellet }, fight);
  const hits = pulled.hits.map((hit) => ({
    ...hit,
    hit: { ...hit.hit, trace: { ...hit.hit.trace, firedAt } },
  }));
  return landed(context, state, { before, pulled: { ...pulled, hits }, at, enemy });
};
