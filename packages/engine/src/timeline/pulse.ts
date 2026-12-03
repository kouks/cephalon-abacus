import type { DotRule } from '@/build/dotRules';
import { attackerSide } from '@/resolve/dot/tick';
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

/** The stacks of a status that tick on a pulse at a time: those with a seed that last past it. */
const onPulseAt = ({ statuses }: EnemyState, status: string, at: number): readonly OnPulse[] =>
  (statuses.get(status) ?? []).filter(
    (stack): stack is OnPulse => stack.dot !== undefined && stack.amount > 0 && stack.endsAt > at,
  );

const ruleOf = ({ dot }: OnPulse, status: string): DotRule | undefined =>
  dot.built.dots.get(status);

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

/**
 * A status's pulse at the state's time, as one tick (BIBLE §8, T-51): its stacks' seeds added up in
 * binary32, and one +1. In expected value, stacks are shares: the tick happens as likely as the
 * pulse has a stack, with the seeds it then has. It takes the bonuses of its oldest stack; in a fight
 * the engine runs, all its stacks come from one weapon whose bonuses don't change.
 */
export const pulseAt = (state: EnemyState, status: string, target: Target): Ticking | undefined => {
  const stacks = onPulseAt(state, status, state.at);
  const [oldest] = stacks;
  const dot = oldest === undefined ? undefined : ruleOf(oldest, status);
  if (oldest === undefined || dot === undefined) return undefined;
  const share = chanceOfAny(stacks);
  const total = stacks.reduce((sum, stack) => Math.fround(sum + stack.amount * stack.dot.seed), 0);
  const seed = total / share;
  const { built } = oldest.dot;
  const attacker = attackerSide(dot, seed, {
    procTotals: built.procTotals,
    assumptions: built.assumptions,
    target,
  });
  const traced = stacks.map(({ amount, dot: { seed: own } }) => ({ share: amount, seed: own }));
  return { dot, built, seed, share, stacks: traced, attacker, later: [] };
};

/** The status's next pulse, a second on, if a stack lasts past it. If none does, the pulse stops. */
export const nextPulse = (state: EnemyState, status: string): readonly PulseTick[] => {
  const at = state.at + 1;
  return onPulseAt(state, status, at).length > 0 ? [{ kind: 'pulseTick', at, status }] : [];
};
