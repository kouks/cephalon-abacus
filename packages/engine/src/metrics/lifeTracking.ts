import { must } from '@abacus/data/assert';

import type { Kept } from '@/timeline/record';
import type { Stack } from '@/timeline/statuses';

/**
 * A stack of a status on the enemy, from when it landed until it ended or the fight did: how much of
 * one it is (a share in expected value), and the pellet of the hit that inflicted it, where one did.
 */
export type StackLife = {
  readonly status: string;
  readonly t: number;
  readonly until: number;
  readonly amount: number;
  readonly pellet?: number;
};

type Open = Omit<StackLife, 'until'> & { readonly endsAt: number };

type Name = { readonly base: string; readonly before: number; readonly name: string };

/** A status's live stacks as last named: the list they came from, their names, until when all stay live. */
type Named = {
  readonly stacks: readonly Stack[];
  readonly names: readonly string[];
  readonly until: number;
};

/**
 * A fight's stack lives as its kept moments come (ABA-517): those open, by name, and the order they
 * opened in, which those that end together close in; each status's live stacks as last named; each
 * stack's name; and the lives that have ended.
 */
export type Tracking = {
  readonly open: Map<string, Open>;
  readonly order: Map<string, number>;
  readonly named: Map<string, Named>;
  readonly names: Map<Stack, Name>;
  readonly opened: { count: number };
  readonly lives: StackLife[];
};

export const tracking = (): Tracking => ({
  open: new Map(),
  order: new Map(),
  named: new Map(),
  names: new Map(),
  opened: { count: 0 },
  lives: [],
});

const liveAt = (stacks: readonly Stack[], at: number) => stacks.filter(({ endsAt }) => endsAt > at);

/**
 * A stack's name over the kept moments: its status, when it landed and its pellet, and how many before
 * it in the list have those, as the list keeps them oldest first. It is kept while that count holds.
 */
const nameOf = (
  status: string,
  stack: Stack,
  {
    count,
    names,
  }: Pick<Tracking, 'names'> & {
    readonly count: Map<string, number>;
  },
) => {
  const was = names.get(stack);
  const base = was?.base ?? `${status}|${String(stack.landed?.at)}|${String(stack.landed?.pellet)}`;
  const before = count.get(base) ?? 0;
  count.set(base, before + 1);
  if (was?.before === before) return was.name;
  const name = `${base}|${String(before)}`;
  names.set(stack, { base, before, name });
  return name;
};

const openOf = (status: string, stack: Stack, at: number): Open => ({
  status,
  t: stack.landed?.at ?? at,
  amount: stack.amount,
  endsAt: stack.endsAt,
  ...(stack.landed?.pellet === undefined ? {} : { pellet: stack.landed.pellet }),
});

/** The status's live stacks named, each open life brought up to date or opened: what dropped out. */
type Renaming = { readonly status: string; readonly stacks: readonly Stack[]; readonly at: number };

const renamed = (tracked: Tracking, { status, stacks, at }: Renaming) => {
  const { open, order, opened } = tracked;
  const live = liveAt(stacks, at);
  const count = new Map<string, number>();
  const names = live.map((stack) => {
    const name = nameOf(status, stack, { count, names: tracked.names });
    const was = open.get(name);
    if (was === undefined) {
      open.set(name, openOf(status, stack, at));
      order.set(name, opened.count);
      opened.count += 1;
    } else if (was.endsAt !== stack.endsAt) open.set(name, { ...was, endsAt: stack.endsAt });
    return name;
  });
  const now = new Set(names);
  const dropped = (tracked.named.get(status)?.names ?? []).filter((name) => !now.has(name));
  const until = live.reduce((soonest, { endsAt }) => Math.min(soonest, endsAt), Infinity);
  tracked.named.set(status, { stacks, names, until });
  return dropped;
};

/** The named lives closed at the time, in the order they opened. */
const close = (tracked: Tracking, names: readonly string[], at: number) => {
  const orderOf = (name: string) => must(tracked.order.get(name), 'An open life has its order');
  for (const name of [...names].sort((one, other) => orderOf(one) - orderOf(other))) {
    const { endsAt, ...life } = must(tracked.open.get(name), 'A life closes once');
    tracked.lives.push({ ...life, until: Math.min(endsAt, at) });
    tracked.open.delete(name);
    tracked.order.delete(name);
  }
};

/**
 * One kept moment. A status whose list of stacks is the one it had, with none of its live ones ended
 * since, is passed over: most moments change few statuses. The others are named again, and a life
 * whose stack dropped out of them, or whose status is gone, ends.
 */
export const atMoment = (tracked: Tracking, { at, statuses }: Pick<Kept, 'at' | 'statuses'>) => {
  const dropped: string[] = [];
  for (const [status, stacks] of statuses) {
    const last = tracked.named.get(status);
    if (last?.stacks === stacks && at < last.until) continue;
    dropped.push(...renamed(tracked, { status, stacks, at }));
  }
  for (const [status, { names }] of tracked.named) {
    if (statuses.has(status)) continue;
    dropped.push(...names);
    tracked.named.delete(status);
  }
  close(tracked, dropped, at);
};

/** Every life, oldest first: those still open end with the fight. */
export const livesTo = (tracked: Tracking, lasted: number): readonly StackLife[] => {
  close(tracked, [...tracked.open.keys()], lasted);
  return tracked.lives.sort((one, other) => one.t - other.t);
};
