import type { Kept } from '@/timeline/record';
import type { Stack } from '@/timeline/statuses';

/** A switch earning stacks, or renewing them at the same count: its stacks after, and their end. */
export type Earned = {
  readonly key: string;
  readonly t: number;
  readonly stacks: number;
  /** When the last of its stacks ends. */
  readonly until: number;
};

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

const liveAt = (stacks: readonly Stack[], at: number) => stacks.filter(({ endsAt }) => endsAt > at);

const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0);

/**
 * Each moment a switch earned: where one of its stacks landed then. A moment can be kept more than
 * once, for each event in it, and its last holds what the switch came to.
 */
export const earnedOf = (kept: readonly Kept[], keys: readonly string[]): readonly Earned[] => {
  const earned = new Map<string, Earned>();
  for (const { at, switches } of kept) {
    for (const key of keys) {
      const live = liveAt(switches.get(key) ?? [], at);
      if (!live.some(({ landed }) => landed?.at === at)) continue;
      const stacks = sum(live.map(({ amount }) => amount));
      const until = Math.max(...live.map(({ endsAt }) => endsAt));
      earned.set(`${key}@${String(at)}`, { key, t: at, stacks, until });
    }
  }
  return [...earned.values()];
};

type Open = Omit<StackLife, 'until'> & { readonly endsAt: number };

/**
 * A stack's name over the kept states: its status, when it landed and its pellet, and how many before
 * it in the list have those, as the list keeps them oldest first.
 */
const namesOf = (status: string, stacks: readonly Stack[]) => {
  const count = new Map<string, number>();
  return stacks.map((stack) => {
    const base = `${status}|${String(stack.landed?.at)}|${String(stack.landed?.pellet)}`;
    const before = count.get(base) ?? 0;
    count.set(base, before + 1);
    return [`${base}|${String(before)}`, stack] as const;
  });
};

const openOf = (status: string, stack: Stack, at: number): Open => ({
  status,
  t: stack.landed?.at ?? at,
  amount: stack.amount,
  endsAt: stack.endsAt,
  ...(stack.landed?.pellet === undefined ? {} : { pellet: stack.landed.pellet }),
});

const closed = ({ endsAt, ...life }: Open, at: number): StackLife => ({
  ...life,
  until: Math.min(endsAt, at),
});

/**
 * Every stack of a status on the enemy, oldest first: it ends where its timer ran out, or where a
 * newer one pushed it past the most, or where the fight did. A refresh (Heat's) moves its end.
 */
export const stackLivesOf = (kept: readonly Kept[], lasted: number): readonly StackLife[] => {
  const open = new Map<string, Open>();
  const lives: StackLife[] = [];
  for (const { at, statuses } of kept) {
    const seen = new Set<string>();
    for (const [status, stacks] of statuses) {
      for (const [name, stack] of namesOf(status, liveAt(stacks, at))) {
        seen.add(name);
        const was = open.get(name);
        open.set(
          name,
          was === undefined ? openOf(status, stack, at) : { ...was, endsAt: stack.endsAt },
        );
      }
    }
    for (const [name, life] of open) {
      if (seen.has(name)) continue;
      lives.push(closed(life, at));
      open.delete(name);
    }
  }
  lives.push(...[...open.values()].map((life) => closed(life, lasted)));
  return lives.sort((one, other) => one.t - other.t);
};
