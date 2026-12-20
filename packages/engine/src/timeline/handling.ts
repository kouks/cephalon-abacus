import { assertNever } from '@abacus/data/assert';

import { isMark, isShot, placedOn, type Shot, type TimelineEvent } from './events';
import { explosionsOf, strikingNow } from './explosion';
import type { Context, Fighting, Setup } from './fighting';
import { foeNow, foeOf } from './foes';
import { rampAt } from './beam';
import { strikesNow } from './combo';
import { landed } from './landing';
import { onDying } from './dying';
import { cleaved, type Swing } from './cleave';
import { bounced, chained } from './jumps';
import { pierced } from './pierce';
import { spreadHits } from './spreadHit';
import type { Handled } from './reached';
import { onExplosion, outOf, setOffNow } from './goingOff';
import { splashed } from './splash';
import { isTicking, onTicking } from './onTicks';
import { armedNow } from './onSwitches';
import { afterShot, onSwap } from './incarnon';
import { sniperAfter, sniperStrikes } from './sniper';
import type { Handler } from './run';
import { onMark } from './statusCombo';
import { afterReload } from './strikes';
import { reloading } from './reloading';
import { meleeAfter, swingNow } from './rotation';
import { pullTrigger } from './trigger';
import type { CycleEvent } from './weaponCycle';
import { advance, isRefilled } from './weaponCycle';

type Fire = Extract<TimelineEvent, { kind: 'fire' }>;

type Reacher = (context: Context, handled: Handled, swing: Swing) => Handled;

/**
 * What a shot reaches past its target, in order: its explosions, punch-through, a swing's, a beam's
 * chain, a throw's bounces and what hooks spread of its hits (BIBLE §18).
 */
const REACHERS: readonly Reacher[] = [splashed, pierced, cleaved, chained, bounced, spreadHits];

const beyondTarget = (context: Context, handled: Handled, swing: Swing) =>
  REACHERS.reduce((sofar, reacher) => reacher(context, sofar, swing), handled);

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
  const from = context.hits.length + pulled.hits.length;
  const hit = landed(context, state, { before, pulled, at, enemy: target });
  const pull = { strikes: shot.strikes, at, weight, enemy: target, ...ramp, melee: armed.melee };
  const after = beyondTarget(context, hit, pull);
  const others = context.hits.slice(from);
  const melee = meleeAfter(armed, state, { at, hits: pulled.hits, roller, others });
  const sniper = sniperAfter(armed.sniper, state.sniper, { at, hits: pulled.hits });
  const cycled = advance(melee.cycle, { state: after.state.cycle, event }, roller);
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

/** A shot, once it has set off what the last one left out (ABA-466), and what it leaves out itself. */
const onFiring = (context: Context, state: Fighting, event: Fire): Handled => {
  const before = setOffNow(context, state, event.at);
  const fired = onFire(context, before.state, event);
  return {
    state: { ...fired.state, ...outOf(fired.next) },
    next: [...before.next, ...fired.next],
  };
};

/** A shot, or an explosion one set off, and what an Incarnon weapon's gauge makes of its hits. */
const onShot = (context: Context, state: Fighting, event: Shot) => {
  const from = context.hits.length;
  const handled =
    event.kind === 'fire' ? onFiring(context, state, event) : onExplosion(context, state, event);
  return afterShot(context, state, { handled, from, at: event.at });
};

const onCycle = (context: Context, state: Fighting, event: CycleEvent) => {
  const { cycle, thrown } = armedNow(context, state, event.at);
  const cycled = advance(cycle, { state: state.cycle, event }, context.roller);
  const handled = { state: { ...state, cycle: cycled.state }, next: cycled.next };
  const throwing = { at: event.at, thrown };
  return event.kind === 'reloadStart' && !isRefilled(state.cycle)
    ? reloading(context.castReload, handled, throwing)
    : handled;
};

/** What each event does to the fight, against the target its setup is armed for. */
export const handlerOf =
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
        return onDying(context, state, event);
      default:
        return assertNever(event);
    }
  };
