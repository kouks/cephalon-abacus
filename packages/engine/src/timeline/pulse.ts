import type { DotRule } from '@/build/dotRules';
import { attackerSide, bonusesOf, statusDamageFactor } from '@/resolve/dot/tick';
import type { Target } from '@/resolve/target';

import type { EnemyState } from './enemyState';
import type { Stack, StackDot } from './statuses';
import type { Ticking } from './ticking';

/** The next pulse of a status whose stacks tick together on the enemy (BIBLE §8, T-51). */
export type PulseTick = {
  readonly kind: 'pulseTick';
  readonly at: number;
  readonly status: string;
};

/** The statuses whose pulse is running, with its next pulse to come. */
export type Pulsing = ReadonlySet<string>;

type OnPulse = Stack & { readonly dot: StackDot };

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

/** The stacks of a status that tick on a pulse at a time: those with a seed that last to it. */
const onPulseAt = ({ statuses }: EnemyState, status: string, at: number): readonly OnPulse[] =>
  (statuses.get(status) ?? []).filter((stack): stack is OnPulse => {
    const { dot, endsAt, amount } = stack;
    return dot !== undefined && amount > 0 && ticksAt({ dot, endsAt }, status, at);
  });

type Started = { readonly pulsing: Pulsing; readonly next: readonly PulseTick[] };

/**
 * The pulses a moment starts: of each status a stack of which lands then, and no pulse runs. The
 * first stack ticks at once, or after its status's delay; a stack that comes while the pulse runs
 * waits for its next pulse. The stacks left when a pulse stops have ticked their last, and start none.
 */
export const pulsesStarted = (state: EnemyState, pulsing: Pulsing): Started => {
  const next = [...state.statuses.keys()].flatMap((status): readonly PulseTick[] => {
    const landing = onPulseAt(state, status, state.at).find(({ dot }) => dot.since === state.at);
    const rule = landing === undefined ? undefined : ruleOf(landing, status);
    if (rule === undefined || pulsing.has(status)) return [];
    return [{ kind: 'pulseTick', at: state.at + rule.delay, status }];
  });
  return { pulsing: new Set([...pulsing, ...next.map(({ status }) => status)]), next };
};

/** How likely a pulse is to have a stack at all: 1 − Π(1 − share), with a share of at most 1. */
const chanceOfAny = (stacks: readonly OnPulse[]) =>
  1 - stacks.reduce((none, { amount }) => none * (1 - Math.min(amount, 1)), 1);

type Pulsed = { readonly dot: DotRule; readonly first: OnPulse; readonly target: Target };

/**
 * A stack's seed as it adds into the pulse, which ticks with its first stack's bonuses: with its own
 * status damage, which isn't inherited, over the first's, and with its own element and faction too
 * unless `pulseTakesFirstBonuses` (the wiki's "Heat inherit", T-13).
 */
const seedIn = (stack: OnPulse, { dot, first, target }: Pulsed) => {
  const isFirsts = first.dot.built.assumptions.pulseTakesFirstBonuses;
  const bonuses = ({ dot: { built } }: OnPulse) =>
    isFirsts
      ? statusDamageFactor(built.procTotals).value
      : bonusesOf(dot, { procTotals: built.procTotals, target });
  const its = bonuses(first);
  return stack.dot.seed * (its > 0 ? bonuses(stack) / its : 1);
};

/**
 * A status's pulse at the state's time, as one tick (BIBLE §8, T-51): its stacks' seeds added up in
 * binary32, and one +1. In expected value, stacks are shares: the tick happens as likely as the
 * pulse has a stack, with the seeds it then has. It takes the bonuses of its first stack, as Heat's
 * merged instance does, and each stack's seed comes in with its own status damage.
 */
export const pulseAt = (state: EnemyState, status: string, target: Target): Ticking | undefined => {
  const stacks = onPulseAt(state, status, state.at);
  const [first] = stacks;
  const dot = first === undefined ? undefined : ruleOf(first, status);
  if (first === undefined || dot === undefined) return undefined;
  const share = chanceOfAny(stacks);
  const traced = stacks.map((stack) => ({
    share: stack.amount,
    seed: seedIn(stack, { dot, first, target }),
  }));
  const total = traced.reduce((sum, stack) => Math.fround(sum + stack.share * stack.seed), 0);
  const seed = total / share;
  const { built } = first.dot;
  const { procTotals, assumptions } = built;
  const attacker = attackerSide(dot, seed, { procTotals, assumptions, target });
  return { dot, built, seed, share, stacks: traced, attacker, later: [] };
};

/** The status's next pulse, a second on, if a stack lasts to it. If none does, the pulse stops. */
export const nextPulse = (state: EnemyState, status: string): readonly PulseTick[] => {
  const at = state.at + 1;
  return onPulseAt(state, status, at).length > 0 ? [{ kind: 'pulseTick', at, status }] : [];
};
