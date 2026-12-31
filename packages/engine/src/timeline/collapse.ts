import { collapsedBy } from '@/hooks/procHooks';
import { reachesTarget } from '@/resolve/factors/rangeFactor';
import type { TickTrace } from '@/trace/hitTrace';

import type { EnemyState } from './enemyState';
import { landTick } from './landTick';
import type { Fight, PelletHit } from './pellet';
import { oneTickOf, type OnPulse } from './pulse';
import type { Stack } from './statuses';
import type { Ticking } from './ticking';

type Collapsed = { readonly state: EnemyState; readonly ticks: readonly TickTrace[] };

/** Seconds within which two moments are one. */
const MOMENT = 1e-9;

/**
 * How many ticks a stack has still to land, one a second from its first: up to its end, and at its
 * very end too if its status waits before its first (T-8). One due now hasn't landed, as a moment's
 * ticks come after its shots.
 * shortcut: a stack that ticks on a pulse counts from when it landed, not from the pulse's own second,
 * so one that joined a running pulse can be a tick off.
 */
const ticksLeft = ({ dot, endsAt }: OnPulse, delay: number, at: number): number => {
  const first = dot.since + delay;
  const last =
    delay > 0 ? Math.floor(endsAt - first + MOMENT) : Math.ceil(endsAt - first - MOMENT) - 1;
  return Math.max(last - Math.max(Math.ceil(at - first - MOMENT), 0) + 1, 0);
};

/** A stack that ends now and ticks no more: kept, so that what ramped with it (Heat's strip) fades. */
const endedAt = ({ amount, duration, landed }: Stack, at: number): Stack => ({
  ...{ amount, duration, endsAt: at },
  ...(landed === undefined ? {} : { landed }),
});

/** A status's stacks as one tick of all they have left, and gone. Those a scenario only counts stay. */
const collapseOne = (state: EnemyState, status: string, fight: Fight): Collapsed => {
  const { at, statuses, collapsed = new Map<string, number>() } = state;
  const stacks = statuses.get(status) ?? [];
  const left = stacks.flatMap((stack): readonly OnPulse[] => {
    const rule = stack.dot?.built.dots.get(status);
    if (stack.dot === undefined || rule === undefined) return [];
    const ticks = ticksLeft({ ...stack, dot: stack.dot }, rule.delay, at);
    return ticks > 0 ? [{ ...stack, dot: stack.dot, ticks }] : [];
  });
  const dot = left[0]?.dot.built.dots.get(status);
  const proc = dot === undefined ? undefined : oneTickOf(left, { dot, target: fight.target });
  if (proc === undefined) return { state, ticks: [] };
  const ended = stacks.map((stack) => (stack.dot === undefined ? stack : endedAt(stack, at)));
  const without = {
    ...state,
    statuses: new Map([...statuses, [status, ended]]),
    collapsed: new Map([...collapsed, [status, at]]),
  };
  return landTick(without, proc, fight);
};

/** The statuses a pull's hits collapse on the enemy, of those hits that get to it. */
const collapsing = (hits: readonly PelletHit[]): ReadonlySet<string> =>
  new Set(
    hits.flatMap(({ built: { procHooks }, hit }) =>
      procHooks === undefined || !reachesTarget(hit.trace.factors) ? [] : collapsedBy(procHooks),
    ),
  );

/**
 * What a pull's hits collapse of the statuses on the enemy, once they and their extra hits have landed
 * (BIBLE §14, ABA-660): each status's stacks deal every tick they have left as one, and end.
 * shortcut: in expected value a hit that may miss collapses them all, as no melee hit misses, and the
 * tick adds no hit to the combo (Relentless Combination's), as a pulse's doesn't.
 */
export const collapsedAfter = (
  state: EnemyState,
  hits: readonly PelletHit[],
  fight: Fight,
): Collapsed =>
  [...collapsing(hits)].reduce<Collapsed>(
    (sofar, status) => {
      const next = collapseOne(sofar.state, status, fight);
      return { state: next.state, ticks: [...sofar.ticks, ...next.ticks] };
    },
    { state, ticks: [] },
  );

/** Whether a proc's ticks have landed already, all at once: those of a hit from then or before. */
export const hasCollapsed = ({ collapsed }: EnemyState, { dot, since }: Ticking): boolean =>
  since !== undefined && since <= (collapsed?.get(dot.status) ?? -Infinity);
