import type { LayersLeft } from '@/resolve/applyHit';

import type { ComboState } from './comboCount';
import type { TimelineEvent } from './events';
import type { Fighting } from './fighting';
import { targetNow } from './foes';
import type { Handler } from './run';
import type { Statuses } from './statuses';
import { NO_STATUSES } from './statuses';

/** The enemy's statuses and the build's switches from a time on, until the next change. */
export type Kept = {
  readonly at: number;
  readonly statuses: Statuses;
  readonly switches: Statuses;
};

/** What the enemy's layers had left from a time on. */
export type LeftAt = { readonly at: number; readonly left: LayersLeft };

/** A melee weapon's counter from a time on, until a shot changes it (BIBLE §12). */
export type ComboAt = { readonly at: number; readonly state: ComboState };

/** The rounds a gun's magazine has left from a time on, until a shot or a reload (ABA-549). */
export type RoundsAt = { readonly at: number; readonly rounds: number };

/** A Tennokai opportunity up from a time until another: its end, or when a heavy attack took it. */
export type Window = { readonly at: number; readonly until: number };

/** The events a timeline marks that the fight's state doesn't keep. */
export type Happened = Extract<TimelineEvent, { kind: HappenedKind }>;
type HappenedKind = 'reloadStart' | 'reloadEnd' | 'kill' | 'cast';

/** What changed over a fight, each time it did (BIBLE §9). */
export type Recorded = {
  readonly kept: readonly Kept[];
  readonly layers: readonly LeftAt[];
  readonly happened: readonly Happened[];
  /**
   * A melee weapon's counter each time a shot set it, and the initial combo it falls back and grows
   * back to (ABA-375). Absent: no counter.
   */
  readonly combo?: { readonly initial: number; readonly states: readonly ComboAt[] };
  /** Each Tennokai opportunity (BIBLE §12, ABA-430). Absent: the fight plays none. */
  readonly tennokai?: readonly Window[];
  /** A gun's magazine each time it changed. Absent: no magazine, or shots that cost nothing. */
  readonly magazine?: readonly RoundsAt[];
};

const keptOf = (state: Fighting, at: number): Kept => ({
  at,
  statuses: targetNow(state).statuses,
  switches: state.switches ?? NO_STATUSES,
});

const HAPPENED: ReadonlySet<TimelineEvent['kind']> = new Set([
  'reloadStart',
  'reloadEnd',
  'kill',
  'cast',
]);

const isHappened = (event: TimelineEvent): event is Happened => HAPPENED.has(event.kind);

const keepCombo = (combos: ComboAt[], { combo }: Fighting, at: number) => {
  if (combo !== undefined && combo !== combos.at(-1)?.state) combos.push({ at, state: combo });
};

/**
 * An opportunity opened, renewed while up, or taken: a new end. One taken ends at once, and one
 * renewed while up goes on, so the windows never overlap.
 */
const keepWindow = (windows: Window[], { tennokai }: Fighting, at: number) => {
  const until = tennokai?.until ?? 0;
  const last = windows.at(-1) ?? { at: 0, until: 0 };
  if (until === last.until) return;
  if (last.until > at) windows[windows.length - 1] = { ...last, until };
  else if (until > at) windows.push({ at, until });
};

type Rounds = (state: Fighting, at: number) => number | undefined;

type Moment = { readonly state: Fighting; readonly at: number };

/** The magazine's rounds, where the cycle changed them: a shot, a reload or a swap. */
const keepRounds = (magazine: RoundsAt[], rounds: Rounds, { state, at }: Moment) => {
  const value = rounds(state, at);
  if (value !== undefined && value !== magazine.at(-1)?.rounds) {
    magazine.push({ at, rounds: value });
  }
};

/** The statuses and switches, where either changed. */
const keepKept = (kept: Kept[], { state, at }: Moment) => {
  const now = keptOf(state, at);
  const last = kept.at(-1);
  if (last?.statuses !== now.statuses || last.switches !== now.switches) kept.push(now);
};

export const sameLeft = (one: LayersLeft, other: LayersLeft) =>
  one.health === other.health && one.shield === other.shield && one.overguard === other.overguard;

type Options = {
  readonly initial: number | undefined;
  readonly tennokai: boolean;
  /** The rounds the magazine has left, as the armed cycle counts them. */
  readonly rounds: Rounds;
};

/**
 * A fight's record from its start, with a melee weapon's initial combo, whether it plays Tennokai and
 * its magazine's rounds, and each event's handler, recording what changed after it. The statuses,
 * switches, counter and cycle are replaced, never changed, so a new one is a new object.
 */
export const recorderOf = (start: Fighting, { initial, tennokai, rounds }: Options) => {
  const kept = [keptOf(start, 0)];
  const layers = [{ at: 0, left: targetNow(start).left }];
  const happened: Happened[] = [];
  const combos: ComboAt[] = [];
  const windows: Window[] = [];
  const magazine: RoundsAt[] = [];
  keepCombo(combos, start, 0);
  keepRounds(magazine, rounds, { state: start, at: 0 });
  const recording =
    (handle: Handler<Fighting>): Handler<Fighting> =>
    (state, event) => {
      const handled = handle(state, event);
      keepKept(kept, { state: handled.state, at: event.at });
      const { left } = targetNow(handled.state);
      if (!sameLeft(layers.at(-1)?.left ?? left, left)) layers.push({ at: event.at, left });
      if (isHappened(event)) happened.push(event);
      keepCombo(combos, handled.state, event.at);
      keepWindow(windows, handled.state, event.at);
      // A gun with no magazine has none from its start.
      const isCycled = handled.state.cycle !== state.cycle && magazine.length > 0;
      if (isCycled) keepRounds(magazine, rounds, { state: handled.state, at: event.at });
      return handled;
    };
  const combo = initial === undefined ? {} : { combo: { initial, states: combos } };
  const recorded: Recorded = {
    kept,
    layers,
    happened,
    ...combo,
    ...(tennokai && { tennokai: windows }),
    ...(magazine.length > 0 && { magazine }),
  };
  return { recorded, recording };
};
