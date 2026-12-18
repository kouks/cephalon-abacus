import { must } from '@abacus/data/assert';

import type { TickTrace } from '@/trace/hitTrace';

import { comboStart } from './combo';
import type { TimelineEvent } from './events';
import type { Context, Fighting, Setup, Swap, TimedHit } from './fighting';
import { clearedAt, firstTarget, foeNow } from './foes';
import { handlerOf } from './handling';
import { roundsNow, switched, switchingStart } from './onSwitches';
import { type Recorded, recorderOf } from './record';
import { firstTurn } from './rotation';
import { type Handler, runUntil } from './run';
import { sniperStart } from './sniper';
import { loaded } from './weaponCycle';

/** How a fight went: its hits and ticks, what changed over it, and its end. */
export type Fought = Recorded & {
  readonly hits: readonly TimedHit[];
  readonly ticks: readonly TickTrace[];
  readonly swaps: readonly Swap[];
  readonly diedAt?: number;
};

/**
 * What waits: an event on an enemy that has died does nothing, and a shot before the weapon is ready
 * again, at its next target, fires once it is (BIBLE §18).
 */
const held = (state: Fighting, event: TimelineEvent) => {
  if ('enemy' in event && foeNow(state, event.enemy).diedAt !== undefined)
    return { state, next: [] };
  const { readyAt = 0 } = state;
  return event.kind === 'fire' && readyAt > event.at
    ? { state, next: [{ ...event, at: readyAt }] }
    : undefined;
};

/** Each event, handled as the setup armed against the target then has it. */
const byTarget = (contexts: readonly Context[]): Handler<Fighting> => {
  const handlers = contexts.map((context) => switched(context, handlerOf(context)));
  return (state, event) =>
    held(state, event) ?? must(handlers[state.target], 'Its target is armed')(state, event);
};

/**
 * A fight over time against a group, one target at a time (BIBLE §9, §18): each setup is armed
 * against its own enemy, and all share the enemies. From a full magazine until every enemy has died
 * or the time is up, each shot pulls the trigger against the target as the hits and ticks before it
 * left it, and each proc ticks against its enemy as it is then.
 */
export const fightGroup = (setups: readonly Setup[], until: number): Fought => {
  const hits: TimedHit[] = [];
  const ticks: TickTrace[] = [];
  const swaps: Swap[] = [];
  const contexts = setups.map((setup) => ({ ...setup, hits, ticks, swaps }));
  const first = must(contexts[0], 'A fight has an enemy');
  const target = firstTarget(first);
  const setup = must(contexts[target], 'A fight has its target');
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
  const state: Fighting = {
    foes: setup.foes.map(({ start: enemy }) => ({ enemy, pulsing: new Set<string>() })),
    target,
    cycle: start.state,
    ...melee,
    ...switching.state,
  };
  const { recorded, recording } = recorderOf(state, {
    initial: setup.combo?.rules.initial,
    tennokai: setup.rotation?.tennokai !== undefined,
    rounds: (now, at) => roundsNow(must(contexts[now.target], 'Its target'), now, at),
  });
  const handle = recording(byTarget(contexts));
  const end = runUntil({ state, events: [...start.next, ...switching.next] }, handle, until);
  const died = clearedAt(end.foes);
  return { hits, ticks, swaps, ...recorded, ...(died === undefined ? {} : { diedAt: died }) };
};

/** A fight over time against one enemy, or the setup's group (BIBLE §9). */
export const fightUntil = (setup: Setup, until: number): Fought => fightGroup([setup], until);
