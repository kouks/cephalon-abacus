import type { DotRule } from '@/build/dotRules';

import { aroundOf, tickedOn } from './around';
import type { EnemyState } from './enemyState';
import { type Placed, placedOn } from './events';
import type { Context, Fighting } from './fighting';
import { foeNow, foeOf } from './foes';
import { nextPulse, pulseAt, type PulseTick } from './pulse';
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

/**
 * A status's stacks on an enemy that has died, where its pulse outlives the enemy as Gas's cloud does
 * (the wiki's Gas page, Update 27.3): those with a seed all last as long as they had left on average
 * as it died, each by its share in expected value. None of any other status.
 */
export const lingering = (host: EnemyState, status: string, diedAt: number): EnemyState => {
  const stacks = (host.statuses.get(status) ?? []).filter(
    ({ dot, endsAt }) => endsAt > diedAt && dot?.built.dots.get(status)?.lingers === true,
  );
  const all = stacks.reduce((sum, { amount }) => sum + amount, 0);
  const endsAt = stacks.reduce((sum, stack) => sum + (stack.amount / all) * stack.endsAt, 0);
  const left = stacks.map((stack) => ({ ...stack, endsAt }));
  return { ...host, statuses: new Map([[status, left]]) };
};

/**
 * A pulse whose enemy has died: a cloud that outlives it ticks on those around where it stood, at the
 * reach its stacks gave it, until their time is up. Any other ends with its enemy (BIBLE §8, §18).
 */
export const lingered = (context: Context, state: Fighting, event: Placed<PulseTick>): Handled => {
  const { at, status, enemy: from } = event;
  const { enemy, diedAt = at } = foeNow(state, from);
  const host = lingering({ ...enemy, at }, status, diedAt);
  const pulse = pulseAt(host, status, foeOf(context, from).fight.target);
  if (pulse === undefined) return { state, next: [] };
  const next = placedOn(from, nextPulse(host, status));
  return pulsedAround(context, { state, next }, { from, pulse, host });
};
