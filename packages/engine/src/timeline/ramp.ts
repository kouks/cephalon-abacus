import type { Library } from '@abacus/data/load/library';
import type { Ramp, Status, StatusEffect } from '@abacus/data/schema/status';

import type { Assumptions } from '@/assumptions';

import type { Stack, Statuses } from './statuses';
import { presenceOf } from './statuses';

/** Where a ramping effect stood when its status's instance began: since when, and from what step. */
export type RampStart = { readonly since: number; readonly from: number };

/** Each ramping status's start, by its id in statuses.json. */
export type Ramps = ReadonlyMap<string, RampStart>;

export const NO_RAMPS: Ramps = new Map();

/** Seconds within which two moments are one. */
const MOMENT = 1e-9;

const stepsIn = (seconds: number, every: number) => Math.floor(seconds / every + MOMENT);

type Lasting = {
  readonly at: number;
  /** When the instance ends: Infinity while it lasts until the enemy dies. */
  readonly endsAt: number;
  /** What status duration makes of its time: the first stack's duration over the status's own. */
  readonly scale: number;
};

/**
 * How far a ramp has come at a time, from 0 to its steps (the wiki's Heat page): a step every `every`
 * seconds times status duration, from where it began, while the instance lasts, and one back every
 * `back` seconds times status duration once it has ended (T-57).
 */
export const stepAt = (ramp: Ramp, start: RampStart, { at, endsAt, scale }: Lasting): number => {
  const upTo = (time: number) =>
    Math.min(ramp.steps, start.from + stepsIn(time - start.since, ramp.every * scale));
  if (at < endsAt) return upTo(at);
  return Math.max(upTo(endsAt) - stepsIn(at - endsAt, ramp.back * scale), 0);
};

/** A share of what is left, at a step of its ramp: (1 + first)^(step ÷ steps) − 1. */
export const valueAt = ({ first }: StatusEffect, ramp: Ramp, step: number): number =>
  (1 + first) ** (step / ramp.steps) - 1;

/** What a status's instance lasts as, from its stacks: when it ends, and its first stack's scale. */
const lastingOf = (status: Status, stacks: readonly Stack[], at: number): Lasting => {
  const [first] = stacks;
  const own = status.duration ?? Number.POSITIVE_INFINITY;
  const scale = first === undefined || !Number.isFinite(own) ? 1 : first.duration / own;
  return { at, endsAt: Math.max(...stacks.map(({ endsAt }) => endsAt)), scale };
};

const rampOf = ({ effects = [] }: Status): Ramp | undefined =>
  effects.find((effect) => effect.ramp !== undefined)?.ramp;

type Ramped = { readonly statuses: Statuses; readonly ramps?: Ramps; readonly at: number };

/** The step a status's ramp is at, on the enemy as it is: 0 without one. */
const stepOf = (status: Status, { statuses, ramps = NO_RAMPS, at }: Ramped): number => {
  const ramp = rampOf(status);
  const start = ramps.get(status.id);
  const stacks = statuses.get(status.id) ?? [];
  if (ramp === undefined || start === undefined || stacks.length === 0) return 0;
  return stepAt(ramp, start, lastingOf(status, stacks, at));
};

/**
 * What a ramping effect is worth on the enemy at its time (BIBLE §8): its step's value, and in
 * expected value as likely as its instance is there, from its stacks then, or its last ones.
 */
export const rampedValue = (status: Status, effect: StatusEffect, state: Ramped): number => {
  const stacks = state.statuses.get(status.id) ?? [];
  const live = stacks.filter(({ endsAt }) => endsAt > state.at);
  const step = stepOf(status, state);
  if (effect.ramp === undefined || step === 0) return 0;
  return valueAt(effect, effect.ramp, step) * presenceOf(live.length > 0 ? live : stacks);
};

const isLive = (statuses: Statuses, id: string, at: number) =>
  (statuses.get(id) ?? []).some(({ endsAt }) => endsAt > at);

type Landing = {
  readonly library: Pick<Library, 'statuses'>;
  readonly assumptions: Pick<Assumptions, 'rampResumesWhereItIs'>;
};

/**
 * The ramps once stacks have landed: an instance that begins now ramps from where its status's last
 * one has come back to, or from none without `rampResumesWhereItIs` (T-57). One that goes on keeps
 * its start, however many procs join it: they don't speed it up.
 */
export const rampsAfter = (before: Ramped, statuses: Statuses, landing: Landing): Ramps => {
  const { at, ramps = NO_RAMPS } = before;
  const begun = [...statuses.keys()].filter((id) => {
    const status = landing.library.statuses.get(id);
    return status !== undefined && rampOf(status) !== undefined && isLive(statuses, id, at);
  });
  const starts = begun
    .filter((id) => !isLive(before.statuses, id, at))
    .map((id): readonly [string, RampStart] => {
      const status = landing.library.statuses.get(id);
      const resumed = status === undefined ? 0 : stepOf(status, before);
      // Read only where armor is still coming back, where it changes anything (ABA-287).
      const from = resumed > 0 && landing.assumptions.rampResumesWhereItIs ? resumed : 0;
      return [id, { since: at, from }];
    });
  return starts.length === 0 ? ramps : new Map([...ramps, ...starts]);
};

/** The ramps of statuses a scenario puts on the enemy, which are there from the start, all the way. */
export const rampedUp = (
  statuses: Statuses,
  { statuses: rules }: Pick<Library, 'statuses'>,
): Ramps =>
  new Map(
    [...statuses.keys()].flatMap((id) => {
      const status = rules.get(id);
      const ramp = status === undefined ? undefined : rampOf(status);
      return ramp === undefined ? [] : [[id, { since: 0, from: ramp.steps }] as const];
    }),
  );
