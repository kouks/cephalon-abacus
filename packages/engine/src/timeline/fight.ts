import { must } from '@abacus/data/assert';

import type { TickTrace } from '@/trace/hitTrace';

import { comboStart } from './comboCount';
import type { TimelineEvent } from './events';
import type { Foe } from './foe';
import type { Context, Fighting, Setup, TimedHit } from './fighting';
import { clearedAt, firstTarget, foeNow } from './foes';
import { handlerOf } from './handling';
import { roundsNow, switched, switchingStart } from './onSwitches';
import type { Marks, Refilled, Swap } from './marks';
import { type Recorded, recorderOf } from './record';
import { type GroupRecord, groupRecorderOf } from './groupRecord';
import { firstTurn } from './rotation';
import { type Handler, runUntil } from './run';
import { sniperStart } from './sniper';
import { firstShotEnds, loaded } from './weaponCycle';

/** How a fight went: its hits and ticks, what changed over it, and its end. */
export type Fought = Recorded & {
  readonly hits: readonly TimedHit[];
  readonly ticks: readonly TickTrace[];
  readonly swaps: readonly Swap[];
  readonly refilled: readonly Refilled[];
  readonly diedAt?: number;
  /** When the first shot let the weapon go: a fight lasts at least until then (ABA-643). */
  readonly firstShotEnds: number;
  /** A group fight's enemies as it started, and its record (BIBLE §18). Absent: one enemy. */
  readonly group?: GroupRecord & { readonly start: readonly Foe[] };
};

/** What reaches the others though its enemy has died: an explosion, a burst, and a cloud's hits. */
const OUTLIVING: ReadonlySet<TimelineEvent['kind']> = new Set([
  'explosion',
  'burst',
  'pulseTick',
  'cloud',
]);

/**
 * What waits: an event on an enemy that has died does nothing, but what outlives it, and a shot before
 * the weapon is ready again, at its next target, fires once it is (BIBLE §18).
 */
const held = (state: Fighting, event: TimelineEvent) => {
  const isGone = 'enemy' in event && foeNow(state, event.enemy).diedAt !== undefined;
  if (isGone && !OUTLIVING.has(event.kind)) return { state, next: [] };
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

/** The fight as it starts against its target, with what comes first: its first shot and switches. */
const startOf = (setup: Context, target: number) => {
  const combo = setup.combo === undefined ? undefined : comboStart(setup.combo.rules);
  const { cycle, ...turn } = firstTurn(setup, combo);
  const start = loaded(cycle, 0, setup.roller);
  const switching = switchingStart(setup);
  const state: Fighting = {
    foes: setup.foes.map(({ start: enemy }) => ({ enemy, pulsing: new Set<string>() })),
    target,
    cycle: start.state,
    ...(combo === undefined ? {} : { combo }),
    ...(setup.swings === undefined ? {} : { swing: 0 }),
    ...(setup.sniper === undefined ? {} : { sniper: sniperStart(setup.sniper.rules) }),
    ...turn,
    ...switching.state,
  };
  return { state, events: [...start.next, ...switching.next], ends: firstShotEnds(cycle) };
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
  const marks: Marks = { swaps: [], refilled: [] };
  const landedOn = { hits, ticks, hitsOn: [] as number[], ticksOn: [] as number[] };
  const contexts = setups.map((setup) => ({ ...setup, ...landedOn, ...marks }));
  const first = must(contexts[0], 'A fight has an enemy');
  const target = firstTarget(first);
  const setup = must(contexts[target], 'A fight has its target');
  const start = startOf(setup, target);
  const { recorded, recording } = recorderOf(start.state, {
    rules: setup.combo?.rules,
    tennokai: setup.rotation?.tennokai !== undefined,
    rounds: (now, at) => roundsNow(must(contexts[now.target], 'Its target'), now, at),
  });
  const grouped = groupRecorderOf(start.state, landedOn);
  const handled = byTarget(contexts);
  const handle = recording(first.group === undefined ? handled : grouped.recording(handled));
  const died = clearedAt(runUntil(start, handle, until).foes);
  const group = first.group && { group: { ...grouped.record, start: first.foes } };
  return {
    hits,
    ticks,
    ...marks,
    ...recorded,
    ...group,
    firstShotEnds: start.ends,
    ...(died !== undefined && { diedAt: died }),
  };
};

/** A fight over time against one enemy, or the setup's group (BIBLE §9). */
export const fightUntil = (setup: Setup, until: number): Fought => fightGroup([setup], until);
