import type { DotRule } from '@/build/dotRules';

import { aroundOf, tickedOn } from './around';
import type { EnemyState } from './enemyState';
import type { Context } from './fighting';
import { foeOf } from './foes';
import { pulseAt } from './pulse';
import type { Handled } from './reached';
import type { Ticking } from './ticking';

/**
 * Metres a status reaches around its enemy with some stacks: Gas's cloud is 3 m, and 0.3 m more for
 * each stack after the first, up to 6 m (the wiki's Gas page). Absent a reach: none.
 */
type Reaching = { readonly reach?: number; readonly grows?: DotRule['grows'] };

export const reachWith = ({ reach = 0, grows }: Reaching, stacks: number) =>
  grows === undefined
    ? reach
    : Math.min(reach + grows.perStack * Math.max(stacks - 1, 0), grows.upTo);

type Pulsed = {
  readonly from: number;
  /** The pulse as it landed on its enemy. */
  readonly pulse: Ticking;
  /** Its enemy, at the pulse's time. */
  readonly host: EnemyState;
};

/**
 * A pulse reaching the other enemies alive within its status's reach of the enemy it sits on, as
 * Electricity's and Gas's do (BIBLE §8, §18): each takes the pulse's one tick, its stacks' seeds with
 * the first's bonuses, on its own state and with its own faction. Their stacks stay on the one enemy.
 */
export const pulsedAround = (context: Context, handled: Handled, pulsed: Pulsed): Handled => {
  const { from, pulse, host } = pulsed;
  if (pulse.dot.reach === undefined || context.foes.length < 2) return handled;
  const stacks = pulse.stacks.reduce((sum, { share }) => sum + share, 0);
  const reach = reachWith(pulse.dot, stacks);
  return aroundOf(context, handled.state, { from, reach }).reduce((sofar, enemy) => {
    const proc = pulseAt(host, pulse.dot.status, foeOf(context, enemy).fight.target);
    return proc === undefined ? sofar : tickedOn(context, sofar, { at: host.at, proc, enemy });
  }, handled);
};
