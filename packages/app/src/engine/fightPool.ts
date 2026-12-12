import type { Progress, RunsResult } from '@abacus/engine';
import { mergeRuns } from '@abacus/engine';

import type { FightReply, RunsReply } from './protocol';

/** About how long a Worker's batches in flight take: a newer fight starts within about this (ABA-323). */
export const BATCH_MS = 100;

/** Progress is told at most this often, and at the end: each time, the screen renders again. */
export const PROGRESS_MS = 250;

type Range = { readonly from: number; readonly to: number };

/** A Worker of the pool: it fights the scenario's runs in the range. */
export type Fighter = (scenario: unknown, range: Range) => Promise<RunsReply>;

type Job = {
  readonly scenario: unknown;
  readonly total: number;
  readonly onProgress?: Progress | undefined;
  readonly resolve: (reply: FightReply | undefined) => void;
  readonly parts: RunsResult[];
  /** The next run no Worker has taken yet. */
  next: number;
  done: number;
  /** When progress was last told. */
  told: number;
};

/** As many runs as take about a batch at this pace, ms a run: one until a batch is timed. */
const sizeOf = (pace: number | undefined, left: number) =>
  pace === undefined ? 1 : Math.min(left, Math.max(1, Math.floor(BATCH_MS / pace)));

/** A batch's runs added to its fight: the fight's reply once a problem or its last run is in. */
const landed = (of: Job, reply: RunsReply): FightReply | undefined => {
  if (reply.status !== 'ran') return reply;
  of.parts.push(reply.part);
  of.done += reply.part.runs.length;
  const now = performance.now();
  if (of.done === of.total || now - of.told >= PROGRESS_MS) {
    of.told = now;
    of.onProgress?.(of.done, of.total);
  }
  return of.done === of.total ? { status: 'simulated', result: mergeRuns(of.parts) } : undefined;
};

/**
 * A Monte Carlo fight on a pool of Workers (ABA-323), started the first time one is asked for. Each
 * Worker has two batches of the runs left in flight, so it doesn't wait while the page is busy: one
 * run first, then as many as took about `BATCH_MS` the last time, the other's queued before it
 * counting, until none are left; their ranges are merged into the whole fight. A newer fight drops
 * the older, which resolves to undefined: each Worker takes the newer's runs once its batches are in.
 */
export const fightPool = (fighters: () => readonly Fighter[]) => {
  let job: Job | undefined;
  let idle: Fighter[] | undefined;

  const land = (of: Job, reply: RunsReply) => {
    const final = job === of ? landed(of, reply) : undefined;
    if (final === undefined) return;
    job = undefined;
    of.resolve(final);
  };

  const work = async (fighter: Fighter) => {
    let paced: { readonly of: Job; readonly pace: number } | undefined;
    for (let of = job; of !== undefined && of.next < of.total; of = job) {
      const from = of.next;
      const to = from + sizeOf(paced?.of === of ? paced.pace : undefined, of.total - from);
      of.next = to;
      const started = performance.now();
      land(of, await fighter(of.scenario, { from, to }));
      paced = { of, pace: (performance.now() - started) / (to - from) };
    }
    idle?.push(fighter);
  };

  return (scenario: unknown, total: number, onProgress?: Progress) =>
    new Promise<FightReply | undefined>((resolve) => {
      job?.resolve(undefined);
      job = { scenario, total, onProgress, resolve, parts: [], next: 0, done: 0, told: -Infinity };
      idle ??= fighters().flatMap((fighter) => [fighter, fighter]);
      for (const fighter of idle.splice(0)) void work(fighter);
    });
};
