import { assertNever } from '@abacus/data/assert';

import type { TickTrace } from '@/trace/hitTrace';

import { isMark, isShot, placedOn, type Shot, type TimelineEvent } from './events';
import { explosionsOf, strikingNow } from './explosion';
import type { Context, Fighting, Setup, Swap, TimedHit } from './fighting';
import { clearedAt, foeNow, foeOf, onDeath } from './foes';
import { rampAt } from './beam';
import { comboStart, strikesNow } from './combo';
import { landed, onExplosion } from './landing';
import { isTicking, onTicking } from './onTicks';
import { armedNow, roundsNow, switched, switchingStart } from './onSwitches';
import { afterShot, onSwap } from './incarnon';
import { sniperAfter, sniperStart, sniperStrikes } from './sniper';
import { type Handler, runUntil } from './run';
import { onMark } from './statusCombo';
import { afterReload } from './strikes';
import { reloading } from './reloading';
import { firstTurn, meleeAfter, swingNow } from './rotation';
import { pullTrigger } from './trigger';
import { type Recorded, recorderOf } from './record';
import type { CycleEvent } from './weaponCycle';
import { advance, loaded } from './weaponCycle';

type Fire = Extract<TimelineEvent, { kind: 'fire' }>;

/** What a shot strikes: a stance's swing, a combo's or sniper combo's count, or its hooks' shot. */
const shotStrikes = (armed: Setup, state: Fighting, at: number) =>
  strikesNow(swingNow(armed, state), state.combo, at) ??
  sniperStrikes(armed.sniper, state.sniper, at) ??
  armed.hooked?.(state.cycle.shots) ??
  armed.strikes;

/**
 * A shot against the target as it is then: stacks that have ended by then do nothing (BIBLE §3). Its
 * delayed explosions go off later, on the same enemy, at the stats it fired at (ABA-412).
 */
const onFire = (context: Context, state: Fighting, event: Fire) => {
  const { at, weight } = event;
  const { target } = state;
  const before = { ...foeNow(state, target).enemy, at };
  const armed = armedNow(context, state, at);
  const beam = armed.strikes[0]?.built.attack.beam;
  const ramp = beam === undefined ? {} : { ramp: rampAt(beam, state.beam, at) };
  const now = shotStrikes(armed, state, at);
  const strikes = state.reloaded === true ? afterReload(now) : now;
  const shot = { strikes: strikingNow(strikes), weight, ...ramp };
  const pulled = pullTrigger(before, shot, foeOf(context, target).fight);
  const { roller } = context;
  const melee = meleeAfter(armed, state, { at, hits: pulled.hits, roller });
  const sniper = sniperAfter(armed.sniper, state.sniper, { at, hits: pulled.hits });
  const after = landed(context, state, { before, pulled, at, enemy: target });
  const cycled = advance(melee.cycle, { state: state.cycle, event }, roller);
  return {
    state: {
      ...after.state,
      cycle: cycled.state,
      ...melee.state,
      ...sniper,
      ...(ramp.ramp === undefined ? {} : { beam: { at, share: ramp.ramp } }),
    },
    next: [
      ...after.next,
      ...cycled.next,
      ...placedOn(target, explosionsOf(strikes, { at, weight, pellets: pulled.pellets })),
    ],
  };
};

/** A shot, or an explosion one set off, and what an Incarnon weapon's gauge makes of its hits. */
const onShot = (context: Context, state: Fighting, event: Shot) => {
  const from = context.hits.length;
  const handled =
    event.kind === 'fire' ? onFire(context, state, event) : onExplosion(context, state, event);
  return afterShot(context, state, { handled, from, at: event.at });
};

const onCycle = (context: Context, state: Fighting, event: CycleEvent) => {
  const { cycle, thrown } = armedNow(context, state, event.at);
  const cycled = advance(cycle, { state: state.cycle, event }, context.roller);
  const handled = { state: { ...state, cycle: cycled.state }, next: cycled.next };
  const throwing = { at: event.at, thrown };
  return event.kind === 'reloadStart' ? reloading(context.castReload, handled, throwing) : handled;
};

const handlerOf =
  (context: Context): Handler<Fighting> =>
  (state, event) => {
    if (isTicking(event)) return onTicking(context, state, event);
    if (isMark(event)) return { state: onMark(context, state, event), next: [] };
    if (isShot(event)) return onShot(context, state, event);
    switch (event.kind) {
      case 'incarnonSwap':
        return onSwap(context, state, event.at);
      case 'reloadStart':
      case 'reloadEnd':
        return onCycle(context, state, event);
      case 'enemyDeath':
        return onDeath(state, event);
      default:
        return assertNever(event);
    }
  };

/** How a fight went: its hits and ticks, what changed over it, and its end. */
export type Fought = Recorded & {
  readonly hits: readonly TimedHit[];
  readonly ticks: readonly TickTrace[];
  readonly swaps: readonly Swap[];
  readonly diedAt?: number;
};

/**
 * A fight over time, from a full magazine until the enemy dies or the time is up (BIBLE §9): each shot
 * pulls the trigger against the enemy as the hits and ticks before it left it, and each proc ticks
 * against the enemy as it is then.
 */
export const fightUntil = (setup: Setup, until: number): Fought => {
  const hits: TimedHit[] = [];
  const ticks: TickTrace[] = [];
  const swaps: Swap[] = [];
  const combo = setup.combo === undefined ? undefined : comboStart(setup.combo.rules);
  const { cycle, ...turn } = firstTurn(setup, combo);
  const start = loaded(cycle, 0, setup.roller);
  const melee = {
    ...(combo === undefined ? {} : { combo }),
    ...(setup.swings === undefined ? {} : { swing: 0 }),
    ...(setup.sniper === undefined ? {} : { sniper: sniperStart(setup.sniper.rules) }),
    ...turn,
  };
  const switching = switchingStart(setup);
  const context = { ...setup, hits, ticks, swaps };
  const state: Fighting = {
    foes: setup.foes.map(({ start: enemy }) => ({ enemy, pulsing: new Set<string>() })),
    target: 0,
    cycle: start.state,
    ...melee,
    ...switching.state,
  };
  const { recorded, recording } = recorderOf(state, {
    initial: setup.combo?.rules.initial,
    tennokai: setup.rotation?.tennokai !== undefined,
    rounds: (now, at) => roundsNow(context, now, at),
  });
  const handle = recording(switched(context, handlerOf(context)));
  const end = runUntil({ state, events: [...start.next, ...switching.next] }, handle, until);
  const died = clearedAt(end.foes);
  return { hits, ticks, swaps, ...recorded, ...(died === undefined ? {} : { diedAt: died }) };
};
