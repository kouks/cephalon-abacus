import { assertNever } from '@abacus/data/assert';

import type { Placed, TimelineEvent } from './events';
import { placedOn } from './events';
import { deathOf } from './enemyState';
import type { Context, Fighting } from './fighting';
import { foeNow, foeOf, withFoe } from './foes';
import { type Bursts, onBurst } from './burst';
import { type Cloud, onCloud } from './cloud';
import { hasCollapsed } from './collapse';
import type { FuseEnd } from './fuse';
import { onFuseEnd } from './fuse';
import { landTick } from './landTick';
import { recordOn } from './onRecord';
import type { Pulsing, PulseTick } from './pulse';
import { nextPulse, pulseAt, pulsesStarted } from './pulse';
import { lingered, pulsedAround } from './spread';
import { tickedCombo } from './statusCombo';
import type { ProcTick, Ticking } from './ticking';
import { firstTicks, nextTick } from './ticking';

const without = (pulsing: Pulsing, status: string): Pulsing =>
  new Set([...pulsing].filter((each) => each !== status));

type Landing = { readonly at: number; readonly proc: Ticking; readonly enemy: number };

/**
 * A tick against its enemy as it is at a time, and what follows: the pulses of any stacks it gave the
 * enemy, as a break gives Magnetic's Electricity (BIBLE §8).
 */
const landed = (context: Context, state: Fighting, { at, proc, enemy }: Landing) => {
  const { fight } = foeOf(context, enemy);
  const after = landTick({ ...foeNow(state, enemy).enemy, at }, proc, fight);
  recordOn(context, enemy, { ticks: after.ticks });
  return after.state;
};

/** A proc's tick, and its next tick (BIBLE §8): neither once a hit has landed them all at once. */
export const onTick = (context: Context, state: Fighting, event: Placed<ProcTick>) => {
  const { at, proc, enemy: index } = event;
  if (hasCollapsed(foeNow(state, index).enemy, proc)) return { state, next: [] };
  const enemy = landed(context, state, { at, proc, enemy: index });
  const started = pulsesStarted(enemy, foeNow(state, index).pulsing);
  const combo = tickedCombo(context, state, { kind: 'procTick', at, proc });
  return {
    state: { ...withFoe(state, index, { enemy, pulsing: started.pulsing }), ...combo },
    next: placedOn(index, [
      ...deathOf(enemy, at, proc.built),
      ...nextTick(proc, proc.later),
      ...started.next,
    ]),
  };
};

/** A stack's fuse running out: it goes off, unless it went off early with the others (BIBLE §8). */
export const onFuse = (context: Context, state: Fighting, event: Placed<FuseEnd>) => {
  const { at, enemy } = event;
  const { fight } = foeOf(context, enemy);
  const now = foeNow(state, enemy);
  const after = onFuseEnd({ ...now.enemy, at }, event, fight);
  recordOn(context, enemy, { hits: after.hits.map((hit) => ({ ...hit, at })), ticks: after.ticks });
  const ticks = after.hits.flatMap((hit) => firstTicks(hit, { at, target: fight.target }));
  const started = pulsesStarted(after.state, now.pulsing);
  return {
    state: withFoe(state, enemy, { enemy: after.state, pulsing: started.pulsing }),
    next: placedOn(enemy, [
      ...deathOf(after.state, at, event.dot.built),
      ...ticks,
      ...started.next,
    ]),
  };
};

/**
 * A status's pulse, and its next one if a stack lasts past it (T-51), on its enemy and on the others
 * within its reach (BIBLE §18), or on those alone once its enemy has died.
 */
export const onPulse = (context: Context, state: Fighting, event: Placed<PulseTick>) => {
  const { at, status, enemy: index } = event;
  const now = foeNow(state, index);
  if (now.diedAt !== undefined) return lingered(context, state, event);
  const host = { ...now.enemy, at };
  const pulse = pulseAt(host, status, foeOf(context, index).fight.target);
  if (pulse === undefined) {
    return { state: withFoe(state, index, { pulsing: without(now.pulsing, status) }), next: [] };
  }
  const enemy = landed(context, state, { at, proc: pulse, enemy: index });
  const next = nextPulse(enemy, status);
  const stopped = next.length > 0 ? now.pulsing : without(now.pulsing, status);
  const started = pulsesStarted(enemy, stopped);
  const handled = {
    state: withFoe(state, index, { enemy, pulsing: started.pulsing }),
    next: placedOn(index, [...deathOf(enemy, at, pulse.built), ...next, ...started.next]),
  };
  return pulsedAround(context, handled, { from: index, pulse, host });
};

type OverTime =
  Placed<ProcTick> | Placed<PulseTick> | Placed<FuseEnd> | Placed<Bursts> | Placed<Cloud>;

const TICKING: ReadonlySet<TimelineEvent['kind']> = new Set([
  'procTick',
  'pulseTick',
  'fuseEnd',
  'burst',
  'cloud',
]);

/**
 * A tick, a pulse, a fuse that runs out or a burst: what DoTs do over time (BIBLE §8), and a dead
 * enemy's cloud (ABA-642).
 */
export const isTicking = (event: TimelineEvent): event is OverTime => TICKING.has(event.kind);

/** What a tick, a pulse, a fuse that runs out or a burst does. */
export const onTicking = (context: Context, state: Fighting, event: OverTime) => {
  switch (event.kind) {
    case 'procTick':
      return onTick(context, state, event);
    case 'pulseTick':
      return onPulse(context, state, event);
    case 'fuseEnd':
      return onFuse(context, state, event);
    case 'burst':
      return onBurst(context, state, event);
    case 'cloud':
      return onCloud(context, state, event);
    default:
      return assertNever(event);
  }
};
