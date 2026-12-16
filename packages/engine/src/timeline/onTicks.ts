import { assertNever } from '@abacus/data/assert';

import type { TimelineEvent } from './events';
import { deathOf } from './enemyState';
import type { Context, Fighting } from './fighting';
import type { FuseEnd } from './fuse';
import { onFuseEnd } from './fuse';
import { landTick } from './landTick';
import type { Pulsing, PulseTick } from './pulse';
import { nextPulse, pulseAt, pulsesStarted } from './pulse';
import { tickedCombo } from './statusCombo';
import type { ProcTick, Ticking } from './ticking';
import { firstTicks, nextTick } from './ticking';

const without = (pulsing: Pulsing, status: string): Pulsing =>
  new Set([...pulsing].filter((each) => each !== status));

/**
 * A tick against the enemy as it is at a time, and what follows: the pulses of any stacks it gave the
 * enemy, as a break gives Magnetic's Electricity (BIBLE §8).
 */
const landed = (context: Context, state: Fighting, { at, proc }: { at: number; proc: Ticking }) => {
  const after = landTick({ ...state.enemy, at }, proc, context.fight);
  context.ticks.push(...after.ticks);
  return after.state;
};

/** A proc's tick, and its next tick (BIBLE §8). */
export const onTick = (context: Context, state: Fighting, { at, proc }: ProcTick) => {
  const enemy = landed(context, state, { at, proc });
  const started = pulsesStarted(enemy, state.pulsing);
  const combo = tickedCombo(context, state, { kind: 'procTick', at, proc });
  return {
    state: { ...state, enemy, pulsing: started.pulsing, ...combo },
    next: [...deathOf(enemy, at), ...nextTick(proc, proc.later), ...started.next],
  };
};

/** A stack's fuse running out: it goes off, unless it went off early with the others (BIBLE §8). */
export const onFuse = (context: Context, state: Fighting, event: FuseEnd) => {
  const { at } = event;
  const after = onFuseEnd({ ...state.enemy, at }, event, context.fight);
  context.ticks.push(...after.ticks);
  context.hits.push(...after.hits.map((hit) => ({ ...hit, at })));
  const ticks = after.hits.flatMap((hit) => firstTicks(hit, { at, target: context.fight.target }));
  const started = pulsesStarted(after.state, state.pulsing);
  return {
    state: { ...state, enemy: after.state, pulsing: started.pulsing },
    next: [...deathOf(after.state, at), ...ticks, ...started.next],
  };
};

/** A status's pulse, and its next one if a stack lasts past it (T-51). */
export const onPulse = (context: Context, state: Fighting, { at, status }: PulseTick) => {
  const pulse = pulseAt({ ...state.enemy, at }, status, context.fight.target);
  if (pulse === undefined) {
    return { state: { ...state, pulsing: without(state.pulsing, status) }, next: [] };
  }
  const enemy = landed(context, state, { at, proc: pulse });
  const next = nextPulse(enemy, status);
  const stopped = next.length > 0 ? state.pulsing : without(state.pulsing, status);
  const started = pulsesStarted(enemy, stopped);
  return {
    state: { ...state, enemy, pulsing: started.pulsing },
    next: [...deathOf(enemy, at), ...next, ...started.next],
  };
};

type OverTime = ProcTick | PulseTick | FuseEnd;

const TICKING: ReadonlySet<TimelineEvent['kind']> = new Set(['procTick', 'pulseTick', 'fuseEnd']);

/** A tick, a pulse or a fuse that runs out: what DoTs do over time (BIBLE §8). */
export const isTicking = (event: TimelineEvent): event is OverTime => TICKING.has(event.kind);

/** What a tick, a pulse or a fuse that runs out does. */
export const onTicking = (context: Context, state: Fighting, event: OverTime) => {
  switch (event.kind) {
    case 'procTick':
      return onTick(context, state, event);
    case 'pulseTick':
      return onPulse(context, state, event);
    case 'fuseEnd':
      return onFuse(context, state, event);
    default:
      return assertNever(event);
  }
};
