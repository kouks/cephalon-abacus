import { burstsAt } from './burst';
import type { EnemyState } from './enemyState';
import { placedOn } from './events';
import { deathOf } from './enemyState';
import type { Context, Fighting } from './fighting';
import { foeNow, foeOf, withFoe } from './foes';
import { fusesLit } from './fuse';
import { selfDestructOf } from './parts';
import { statusesSpread } from './statusSpread';
import { recordOn } from './onRecord';
import { pulsesStarted } from './pulse';
import { firstTicks } from './ticking';
import type { Pulled } from './trigger';

type Landing = {
  readonly before: EnemyState;
  readonly pulled: Pulled;
  readonly at: number;
  /** The enemy the pull struck, by its place among the fight's. */
  readonly enemy: number;
  /** Its hits meet no trigger: an explosion's on another enemy, where it meets them once (BIBLE §18). */
  readonly isQuiet?: boolean;
};

/**
 * A pull's hits and ticks on the fight's record, and what follows from the enemy they left (BIBLE
 * §8, §11): their procs' ticks, the pulses and fuses of its statuses, and its death, now or once a
 * part they broke blows up. Stacks that went off at their most burst on the enemies around, and the
 * statuses that spread reach them (§18).
 */
export const landed = (context: Context, state: Fighting, landing: Landing) => {
  const { before, pulled, at, enemy } = landing;
  const quiet = landing.isQuiet === true ? { quiet: true as const } : {};
  const hits = pulled.hits.map((hit) => ({ ...hit, at, ...quiet }));
  recordOn(context, enemy, { hits, ticks: pulled.ticks });
  const { target } = foeOf(context, enemy).fight;
  const started = pulsesStarted(pulled.state, foeNow(state, enemy).pulsing);
  const own = {
    state: withFoe(state, enemy, { enemy: pulled.state, pulsing: started.pulsing }),
    next: placedOn(enemy, [
      ...deathOf(pulled.state, at),
      ...selfDestructOf(before.parts, pulled.state.parts, { target, at }),
      ...pulled.hits.flatMap((hit) => firstTicks(hit, { at, target })),
      ...started.next,
      ...fusesLit(pulled.state),
      ...burstsAt(context, pulled.bursts, at),
    ]),
  };
  return statusesSpread(context, own, { from: enemy, hits: pulled.hits, at });
};
