import type { Fighting } from './fighting';
import type { Handler } from './run';
import type { Stack, Statuses } from './statuses';
import { NO_STATUSES } from './statuses';

/** The enemy's statuses and the build's switches from a time on, until the next change. */
export type Kept = {
  readonly at: number;
  readonly statuses: Statuses;
  readonly switches: Statuses;
};

/** Seconds something was up, and stack-seconds: in expected value, as likely as it was. */
export type Up = { readonly up: number; readonly stacks: number };

/** Each status's, by its id, and each switch's, by its key. */
export type Uptimes = {
  readonly statuses: ReadonlyMap<string, Up>;
  readonly switches: ReadonlyMap<string, Up>;
};

const keptOf = ({ enemy, switches = NO_STATUSES }: Fighting, at: number): Kept => ({
  at,
  statuses: enemy.statuses,
  switches,
});

/** The fight's statuses and switches as they start. */
export const keptAtStart = (state: Fighting): Kept[] => [keptOf(state, 0)];

/**
 * Each event's handler, keeping the statuses and switches whenever they change. Both are replaced,
 * never changed, so a new one is a new map.
 */
export const keeping =
  (kept: Kept[], handle: Handler<Fighting>): Handler<Fighting> =>
  (state, event) => {
    const handled = handle(state, event);
    const now = keptOf(handled.state, event.at);
    const last = kept.at(-1);
    if (last?.statuses !== now.statuses || last.switches !== now.switches) kept.push(now);
    return handled;
  };

/**
 * From one time until another, with no stack added: each stack is live until it ends, and the status
 * is up as likely as some are live, 1 − Π(1 − share) (`presenceOf`), so later from the last to end.
 */
export const upOver = (stacks: readonly Stack[], from: number, until: number): Up => {
  const live = stacks
    .filter(({ endsAt }) => endsAt > from)
    .sort((one, other) => one.endsAt - other.endsAt);
  const endOf = (index: number) => Math.min(live[index]?.endsAt ?? from, until);
  let none = 1;
  let up = 0;
  for (let index = live.length - 1; index >= 0; index -= 1) {
    none *= 1 - Math.min(live[index]?.amount ?? 0, 1);
    const start = index === 0 ? from : endOf(index - 1);
    up += Math.max(endOf(index) - start, 0) * (1 - none);
  }
  const stacked = live.reduce((sum, { amount }, index) => sum + amount * (endOf(index) - from), 0);
  return { up, stacks: stacked };
};

const added = (total: Map<string, Up>, key: string, { up, stacks }: Up) => {
  const sofar = total.get(key) ?? { up: 0, stacks: 0 };
  total.set(key, { up: sofar.up + up, stacks: sofar.stacks + stacks });
};

const addAll = (total: Map<string, Up>, statuses: Statuses, [from, until]: [number, number]) => {
  for (const [key, stacks] of statuses) added(total, key, upOver(stacks, from, until));
};

/** How long each status and switch was up, and its stack-seconds, until the fight ended. */
export const uptimesOf = (kept: readonly Kept[], lasted: number): Uptimes => {
  const statuses = new Map<string, Up>();
  const switches = new Map<string, Up>();
  kept.forEach((each, index) => {
    const stretch: [number, number] = [each.at, Math.min(kept[index + 1]?.at ?? lasted, lasted)];
    if (stretch[1] <= stretch[0]) return;
    addAll(statuses, each.statuses, stretch);
    addAll(switches, each.switches, stretch);
  });
  return { statuses, switches };
};
