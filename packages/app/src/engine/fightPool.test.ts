import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { Scenario } from '@abacus/data/schema/scenario';
import { simulateRuns } from '@abacus/engine';

import { felarxFight } from '@/testing/fight';
import { library } from '@/testing/library';

import { simulateNow } from './evaluateNow';
import { fightPool } from './fightPool';
import type { RunsReply } from './protocol';

type Asked = {
  readonly fighter: number;
  readonly scenario: Scenario;
  readonly from: number;
  readonly to: number;
  /** Answers after `ms` more on the clock: the runs, unless it says otherwise. */
  readonly answer: (ms: number, reply?: RunsReply) => Promise<void>;
};

let now = 0;
beforeEach(() => {
  now = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => now);
});
afterEach(() => {
  vi.restoreAllMocks();
});

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

type Range = { readonly from: number; readonly to: number };

/** A Worker that answers when told to, each batch it was asked for in `asked`. */
const fakeFighter = (fighter: number, asked: Asked[]) => (scenario: unknown, range: Range) =>
  new Promise<RunsReply>((resolve) => {
    const checked = scenario as Scenario;
    asked.push({
      fighter,
      scenario: checked,
      ...range,
      answer: async (ms, reply) => {
        now += ms;
        resolve(reply ?? { status: 'ran', part: simulateRuns(checked, library, range) });
        await settle();
      },
    });
  });

/** A pool of Workers that answer when told to, as they were asked, oldest first. */
const makePool = (count: number) => {
  const asked: Asked[] = [];
  const started = vi.fn();
  const fighters = Array.from({ length: count }, (_, fighter) => fakeFighter(fighter, asked));
  const pool = fightPool(() => {
    started();
    return fighters;
  });
  return { asked, pool, started };
};

const fightOf = (runs: number): Scenario => ({ ...felarxFight, runs, duration: 2 });

const rangesOf = (asked: readonly Asked[]) =>
  asked.map(({ fighter, from, to }) => [fighter, from, to]);

/** Answers every batch from `from` on, each in 10 ms, until none are asked for. */
const answerAll = async (asked: readonly Asked[], from = 0) => {
  for (let at = from; at < asked.length; at += 1) await asked[at]?.answer(10);
};

describe('a Monte Carlo fight on a pool of Workers (ABA-323)', () => {
  it('merges the batches of several Workers into what one fight gives', async () => {
    const { asked, pool } = makePool(3);
    const heard: number[] = [];
    const reply = pool(fightOf(7), 7, (done) => heard.push(done));
    await answerAll(asked);
    expect(await reply).toEqual({ status: 'simulated', result: simulateNow(fightOf(7), library) });
    expect(heard.at(-1)).toBe(7);
    expect(new Set(asked.map(({ fighter }) => fighter))).toEqual(new Set([0, 1, 2]));
  });

  it('keeps two batches on each Worker, a run first, then as many as took about 100 ms', async () => {
    const { asked, pool } = makePool(1);
    void pool(fightOf(20), 20);
    expect(rangesOf(asked)).toEqual([
      [0, 0, 1],
      [0, 1, 2],
    ]);
    await asked[0]?.answer(25);
    await asked[1]?.answer(25);
    await asked[2]?.answer(175);
    expect(rangesOf(asked.slice(2))).toEqual([
      [0, 2, 6],
      [0, 6, 8],
      [0, 8, 10],
    ]);
  });

  it('tells progress at once, then at most every 250 ms, and at the end', async () => {
    const { asked, pool } = makePool(1);
    const heard: number[] = [];
    const reply = pool(fightOf(6), 6, (done) => heard.push(done));
    await asked[0]?.answer(10);
    await asked[1]?.answer(10);
    await asked[2]?.answer(300);
    await reply;
    expect(rangesOf(asked)).toEqual([
      [0, 0, 1],
      [0, 1, 2],
      [0, 2, 6],
    ]);
    expect(heard).toEqual([1, 6]);
  });

  it('drops an older fight for a newer, which each Worker takes once its batches are in', async () => {
    const { asked, pool, started } = makePool(1);
    const older = pool(fightOf(6), 6);
    const newer = pool(fightOf(4), 4);
    expect(await older).toBeUndefined();
    await asked[0]?.answer(10);
    await asked[1]?.answer(10);
    expect(asked.slice(2).map(({ scenario, from, to }) => [scenario.runs, from, to])).toEqual([
      [4, 0, 1],
      [4, 1, 2],
    ]);
    await answerAll(asked, 2);
    expect(await newer).toEqual({ status: 'simulated', result: simulateNow(fightOf(4), library) });
    const count = asked.length;
    void pool(fightOf(2), 2);
    expect(asked.slice(count).map(({ from, to }) => [from, to])).toEqual([
      [0, 1],
      [1, 2],
    ]);
    expect(started).toHaveBeenCalledTimes(1);
  });

  it('gives a batch’s problem as the fight’s reply, and takes no more of its runs', async () => {
    const { asked, pool } = makePool(1);
    const reply = pool(fightOf(6), 6);
    await asked[0]?.answer(10, { status: 'failed', message: 'lost' });
    expect(await reply).toEqual({ status: 'failed', message: 'lost' });
    await asked[1]?.answer(10);
    expect(asked).toHaveLength(2);
  });
});
