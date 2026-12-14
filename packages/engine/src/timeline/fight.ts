import { assertNever } from '@abacus/data/assert';

import type { TickTrace } from '@/trace/hitTrace';

import { isMark, type TimelineEvent } from './events';
import type { Context, Fighting, Setup, Swap, TimedHit } from './fighting';
import { deathOf } from './fighting';
import { selfDestructOf } from './parts';
import { rampAt } from './beam';
import { comboStart, strikesNow } from './combo';
import { fusesLit } from './fuse';
import { isTicking, onTicking } from './onTicks';
import { armedNow, switched, switchingStart } from './onSwitches';
import { afterShot, onSwap } from './incarnon';
import { pulsesStarted } from './pulse';
import { sniperAfter, sniperStart, sniperStrikes } from './sniper';
import { type Handler, runUntil } from './run';
import { afterReload } from './strikes';
import { reloading } from './reloading';
import { firstTicks } from './ticking';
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

/** A shot against the enemy as it is then: stacks that have ended by then do nothing (BIBLE §3). */
const onFire = (context: Context, state: Fighting, event: Fire) => {
  const { at, weight } = event;
  const before = { ...state.enemy, at };
  const armed = armedNow(context, state, at);
  const beam = armed.strikes[0]?.built.attack.beam;
  const ramp = beam === undefined ? {} : { ramp: rampAt(beam, state.beam, at) };
  const now = shotStrikes(armed, state, at);
  const strikes = state.reloaded === true ? afterReload(now) : now;
  const pulled = pullTrigger(before, { strikes, weight, ...ramp }, context.fight);
  const { roller } = context.fight;
  const melee = meleeAfter(armed, state, { at, hits: pulled.hits, roller });
  const sniper = sniperAfter(armed.sniper, state.sniper, { at, hits: pulled.hits });
  context.hits.push(...pulled.hits.map((hit) => ({ ...hit, at })));
  context.ticks.push(...pulled.ticks);
  const { target } = context.fight;
  const ticks = pulled.hits.flatMap((hit) => firstTicks(hit, { at, target }));
  const started = pulsesStarted(pulled.state, state.pulsing);
  const cycled = advance(melee.cycle, { state: state.cycle, event }, roller);
  const fuses = fusesLit(pulled.state);
  return {
    state: {
      ...state,
      enemy: pulled.state,
      cycle: cycled.state,
      pulsing: started.pulsing,
      ...melee.state,
      ...sniper,
      ...(ramp.ramp === undefined ? {} : { beam: { at, share: ramp.ramp } }),
    },
    next: [
      ...deathOf(pulled.state, at),
      ...selfDestructOf(before.parts, pulled.state.parts, { target, at }),
      ...cycled.next,
      ...ticks,
      ...started.next,
      ...fuses,
    ],
  };
};

const onCycle = (context: Context, state: Fighting, event: CycleEvent) => {
  const { cycle } = armedNow(context, state, event.at);
  const cycled = advance(cycle, { state: state.cycle, event }, context.fight.roller);
  const handled = { state: { ...state, cycle: cycled.state }, next: cycled.next };
  return event.kind === 'reloadStart' ? reloading(context.castReload, handled, event.at) : handled;
};

const handlerOf =
  (context: Context): Handler<Fighting> =>
  (state, event) => {
    if (isTicking(event)) return onTicking(context, state, event);
    if (isMark(event)) return { state, next: [] };
    switch (event.kind) {
      case 'fire': {
        const from = context.hits.length;
        const handled = onFire(context, state, event);
        return afterShot(context, state, { handled, from, at: event.at });
      }
      case 'incarnonSwap':
        return onSwap(context, state, event.at);
      case 'reloadStart':
      case 'reloadEnd':
        return onCycle(context, state, event);
      case 'enemyDeath':
        return { state: { ...state, diedAt: event.at }, next: [], isOver: true };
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
  const start = loaded(cycle, 0, setup.fight.roller);
  const melee = {
    ...(combo === undefined ? {} : { combo }),
    ...(setup.swings === undefined ? {} : { swing: 0 }),
    ...(setup.sniper === undefined ? {} : { sniper: sniperStart(setup.sniper.rules) }),
    ...turn,
  };
  const switching = switchingStart(setup);
  const context = { ...setup, hits, ticks, swaps };
  const state: Fighting = {
    enemy: setup.enemy,
    cycle: start.state,
    pulsing: new Set<string>(),
    ...melee,
    ...switching.state,
  };
  const { recorded, recording } = recorderOf(state, setup.combo?.rules.initial);
  const handle = recording(switched(context, handlerOf(context)));
  const end = runUntil({ state, events: [...start.next, ...switching.next] }, handle, until);
  const died = end.diedAt === undefined ? {} : { diedAt: end.diedAt };
  return { hits, ticks, swaps, ...recorded, ...died };
};
