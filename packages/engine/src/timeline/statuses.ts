import type { Stacking } from '@abacus/data/schema/status';

import type { BuiltAttack } from '@/build/buildAttack';

/**
 * What a stack of a status that ticks on the enemy's pulse carries (BIBLE §8): its seed, which has
 * every multiplier of the hit that inflicted it in it, its crit tier's among them, the attack as built
 * for the part it hit, whose bonuses its ticks take, and when it landed.
 */
export type StackDot = {
  readonly seed: number;
  readonly built: BuiltAttack;
  /** Simulated seconds. Only a stack that lands while no pulse runs starts one. */
  readonly since: number;
};

/** When a stack landed, and the pellet of the hit that inflicted it, where a hit did (ABA-264). */
export type Landed = { readonly at: number; readonly pellet?: number };

/**
 * One stack of a status: how much of it there is (1, or a share in expected value), how long it lasts,
 * and when it ends, in simulated seconds. One that ticks on the pulse carries its seed.
 */
export type Stack = {
  readonly amount: number;
  readonly duration: number;
  readonly endsAt: number;
  readonly dot?: StackDot;
  readonly landed?: Landed;
};

/** An enemy's statuses: the stacks of each, by its id in statuses.json, oldest first (BIBLE §8). */
export type Statuses = ReadonlyMap<string, readonly Stack[]>;

/** How a status's stacks join, and the enemy's own cap on them, if it has one. */
export type StatusRule = { readonly stacking: Stacking; readonly cap?: number };

/** A new stack: of which status, when it lands, how much of it, and how long it lasts. */
export type Added = {
  readonly status: string;
  readonly at: number;
  readonly amount: number;
  /** In seconds, with status duration bonuses: Infinity for one that lasts until the enemy dies. */
  readonly duration: number;
  readonly dot?: StackDot | undefined;
  /** The pellet of the hit that inflicted it, where a hit did. */
  readonly pellet?: number | undefined;
};

export const NO_STATUSES: Statuses = new Map();

const liveAt = (stacks: readonly Stack[], at: number) => stacks.filter(({ endsAt }) => endsAt > at);

/** How likely some of these stacks are there: 1 − Π(1 − share), with a share of at most 1. */
export const presenceOf = (stacks: readonly Pick<Stack, 'amount'>[]): number =>
  1 - stacks.reduce((none, { amount }) => none * (1 - Math.min(amount, 1)), 1);

/**
 * How likely some of the stacks live at a time are there: `presenceOf` their live ones, in one pass.
 * A fight asks this for every tick, so it builds no arrays (ABA-517).
 */
const livePresence = (stacks: readonly Stack[], at: number): number => {
  let none = 1;
  for (const { endsAt, amount } of stacks) if (endsAt > at) none *= 1 - Math.min(amount, 1);
  return 1 - none;
};

/** How many status types are on the enemy at a time, each as likely as some of its stacks are there. */
export const statusTypesAt = (statuses: Statuses, at: number): number => {
  let types = 0;
  for (const stacks of statuses.values()) types += livePresence(stacks, at);
  return types;
};

/** How many stacks of a status are live at a time: a share in expected value. Added up in order. */
export const stacksAt = (statuses: Statuses, status: string, at: number): number => {
  let live = 0;
  for (const { endsAt, amount } of statuses.get(status) ?? []) if (endsAt > at) live += amount;
  return live;
};

/** Each status's live stacks at a time: shares in expected value. */
export const stacksOn = (statuses: Statuses, at: number): ReadonlyMap<string, number> =>
  new Map([...statuses.keys()].map((status) => [status, stacksAt(statuses, status, at)]));

const mostOf = ({ stacking, cap = Number.POSITIVE_INFINITY }: StatusRule) =>
  Math.min(stacking.kind === 'capped' ? stacking.most : Number.POSITIVE_INFINITY, cap);

/**
 * The newest stacks up to the most: the oldest go first, however long they have left. Most adds go
 * over no most, and keep the list as it is (ABA-517).
 */
const keepNewest = (stacks: readonly Stack[], most: number): readonly Stack[] => {
  let total = 0;
  for (const { amount } of stacks) total += amount;
  let excess = total - most;
  if (excess <= 0) return stacks;
  return stacks.flatMap((stack) => {
    if (excess <= 0) return [stack];
    const cut = Math.min(stack.amount, excess);
    excess -= cut;
    return stack.amount > cut ? [{ ...stack, amount: stack.amount - cut }] : [];
  });
};

/** Heat: every stack lasts the longest duration among them, from now. */
const refreshed = (stacks: readonly Stack[], at: number): readonly Stack[] => {
  const longest = Math.max(...stacks.map(({ duration }) => duration));
  return stacks.map((stack) => ({ ...stack, endsAt: at + longest }));
};

/** A new stack, joined to the live ones as its status's stacking says (BIBLE §8). */
export const addStack = (
  statuses: Statuses,
  { status, at, amount, duration, dot, pellet }: Added,
  rule: StatusRule,
): Statuses => {
  const live = liveAt(statuses.get(status) ?? [], at);
  const stack = {
    amount,
    duration,
    endsAt: at + duration,
    ...(dot === undefined ? {} : { dot }),
    landed: pellet === undefined ? { at } : { at, pellet },
  };
  const stacks = [...live, stack];
  const joined = rule.stacking.kind === 'merged' ? refreshed(stacks, at) : stacks;
  return new Map([...statuses, [status, keepNewest(joined, mostOf(rule))]]);
};

/** The statuses without the stacks that have ended by a time. */
export const expireAt = (statuses: Statuses, at: number): Statuses =>
  new Map(
    [...statuses]
      .map(([status, stacks]) => [status, liveAt(stacks, at)] as const)
      .filter(([, stacks]) => stacks.length > 0),
  );
