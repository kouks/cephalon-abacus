import type { DotRule } from '@/build/dotRules';
import { joinRatio } from '@/resolve/dot/inherit';
import { attackerSide } from '@/resolve/dot/tick';
import type { Target } from '@/resolve/target';

import type { EnemyState } from './enemyState';
import type { Stack, StackDot } from './statuses';
import { presenceOf } from './statuses';
import type { Ticking } from './ticking';

/** The next pulse of a status whose stacks tick together on the enemy (BIBLE §8, T-51). */
export type PulseTick = {
  readonly kind: 'pulseTick';
  readonly at: number;
  readonly status: string;
};

/** The statuses whose pulse is running, with its next pulse to come. */
export type Pulsing = ReadonlySet<string>;

/** A stack with a seed, as a pulse or a burst adds it in: one tick of it, or `ticks` of them. */
export type OnPulse = Stack & { readonly dot: StackDot; readonly ticks?: number };

/** Seconds within which two moments are one: a pulse's times add up a second at a time. */
const MOMENT = 1e-9;

const ruleOf = ({ dot }: Pick<OnPulse, 'dot'>, status: string): DotRule | undefined =>
  dot.built.dots.get(status);

/**
 * Whether a stack ticks on a pulse at a time: while it lasts, and at the moment it ends too if its
 * status waits before its first tick, as one on its own does (Heat's 1 s to 6 s). One that ticks at
 * once deals nothing at its end (T-8).
 */
const ticksAt = (stack: Pick<OnPulse, 'dot' | 'endsAt'>, status: string, at: number) =>
  (ruleOf(stack, status)?.delay ?? 0) > 0 ? stack.endsAt > at - MOMENT : stack.endsAt > at + MOMENT;

/**
 * The stacks of a status that tick on a pulse at a time: those of a status whose stacks tick
 * together, with a seed, that last to it. Blast's carry a seed too, but go off on their own.
 */
const isOnPulse = (stack: Stack, status: string, at: number): stack is OnPulse => {
  const { dot, endsAt, amount } = stack;
  if (dot === undefined || amount <= 0) return false;
  return ruleOf({ dot }, status)?.ticksTogether === true && ticksAt({ dot, endsAt }, status, at);
};

const onPulseAt = ({ statuses }: EnemyState, status: string, at: number): readonly OnPulse[] =>
  (statuses.get(status) ?? []).filter((stack) => isOnPulse(stack, status, at));

type Started = { readonly pulsing: Pulsing; readonly next: readonly PulseTick[] };

/**
 * When a list's stacks with a seed landed. Lists never change, and a fight asks after every event,
 * most of them ticks that land none, so each list is read once (ABA-517).
 */
const landings = new WeakMap<readonly Stack[], ReadonlySet<number>>();

const landingsOf = (stacks: readonly Stack[]): ReadonlySet<number> => {
  const known = landings.get(stacks);
  if (known !== undefined) return known;
  const times = new Set(stacks.flatMap(({ dot }) => (dot === undefined ? [] : [dot.since])));
  landings.set(stacks, times);
  return times;
};

/** The first of a status's stacks on the pulse that lands at the state's time, without a list of them. */
const landingAt = ({ statuses, at }: EnemyState, status: string): OnPulse | undefined => {
  const stacks = statuses.get(status) ?? [];
  if (!landingsOf(stacks).has(at)) return undefined;
  return stacks.find(
    (stack): stack is OnPulse => stack.dot?.since === at && isOnPulse(stack, status, at),
  );
};

/**
 * The pulses a moment starts: of each status a stack of which lands then, and no pulse runs. The
 * first stack ticks at once, or after its status's delay; a stack that comes while the pulse runs
 * waits for its next pulse. The stacks left when a pulse stops have ticked their last, and start none.
 * A fight asks after every event, so a status whose pulse runs isn't looked into (ABA-517).
 */
export const pulsesStarted = (state: EnemyState, pulsing: Pulsing): Started => {
  const next = [...state.statuses.keys()].flatMap((status): readonly PulseTick[] => {
    if (pulsing.has(status)) return [];
    const landing = landingAt(state, status);
    const rule = landing === undefined ? undefined : ruleOf(landing, status);
    if (rule === undefined) return [];
    return [{ kind: 'pulseTick', at: state.at + rule.delay, status }];
  });
  if (next.length === 0) return { pulsing, next };
  return { pulsing: new Set([...pulsing, ...next.map(({ status }) => status)]), next };
};

type Pulsed = { readonly dot: DotRule; readonly first: OnPulse; readonly target: Target };

/** A stack's seed as it adds into the pulse, which ticks with its first stack's bonuses (T-13). */
const seedIn = (stack: OnPulse, { dot, first, target }: Pulsed) =>
  stack.dot.seed * joinRatio(stack.dot.built, first.dot.built, { dot, target });

/** Stacks of a status as one tick of this rule against a target (BIBLE §8). */
export type Together = { readonly dot: DotRule; readonly target: Target };

/**
 * Stacks as one tick: their seeds added up in binary32, as a pulse or a burst has them. In expected
 * value, stacks are shares: the tick happens as likely as some stack is there, with the seeds it
 * then has. It takes the bonuses of its first stack, as Heat's merged instance does, and each
 * stack's seed comes in with its own status damage.
 */
export const oneTickOf = (stacks: readonly OnPulse[], { dot, target }: Together) => {
  const [first] = stacks;
  if (first === undefined) return undefined;
  const share = presenceOf(stacks);
  const traced = stacks.map((stack) => ({
    share: stack.amount,
    seed: seedIn(stack, { dot, first, target }),
    ...(stack.ticks === undefined ? {} : { ticks: stack.ticks }),
  }));
  const total = traced.reduce(
    (sum, { share: stacked, seed: each, ticks = 1 }) => Math.fround(sum + stacked * each * ticks),
    0,
  );
  const seed = total / share;
  const { built } = first.dot;
  const { procTotals, assumptions } = built;
  const attacker = attackerSide(dot, seed, { procTotals, assumptions, target });
  const ticking: Ticking = { dot, built, seed, share, stacks: traced, attacker, later: [] };
  return ticking;
};

/** A status's pulse at the state's time, as one tick of its stacks, with one +1 (BIBLE §8, T-51). */
export const pulseAt = (state: EnemyState, status: string, target: Target): Ticking | undefined => {
  const stacks = onPulseAt(state, status, state.at);
  const [first] = stacks;
  const dot = first === undefined ? undefined : ruleOf(first, status);
  return dot === undefined ? undefined : oneTickOf(stacks, { dot, target });
};

/** The status's next pulse, a second on, if a stack lasts to it. If none does, the pulse stops. */
export const nextPulse = (state: EnemyState, status: string): readonly PulseTick[] => {
  const at = state.at + 1;
  return onPulseAt(state, status, at).length > 0 ? [{ kind: 'pulseTick', at, status }] : [];
};
