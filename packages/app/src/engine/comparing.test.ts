import { describe, expect, it, vi } from 'vitest';

import type { Scenario } from '@abacus/data/schema/scenario';
import type { Progress } from '@abacus/engine';

import { engineNow } from '@/testing/engine';
import { felarxFight } from '@/testing/fight';
import { felarxExpected } from '@/testing/runs';

import { comparingOn } from './comparing';
import type { Engine } from './connectEngine';
import { keptFights } from './keptFights';
import type { FightReply, Reply } from './protocol';

const failedFor = (scenario: unknown) => ({ status: 'failed', message: String(scenario) }) as const;

/** An engine whose fights wait until told, each by its scenario, and that tells their progress. */
const makeFights = () => {
  const waiting = new Map<unknown, ((reply: FightReply | undefined) => void)[]>();
  const heard = new Map<unknown, Progress>();
  const simulate = vi.fn((scenario: unknown, onProgress?: Progress) => {
    if (onProgress !== undefined) heard.set(scenario, onProgress);
    return new Promise<FightReply | undefined>((resolve) => {
      waiting.set(scenario, [...(waiting.get(scenario) ?? []), resolve]);
    });
  });
  /** Answers every fight of the scenario waiting, then lets what follows from it happen. */
  const settle = async (scenario: unknown, reply?: FightReply) => {
    await new Promise((done) => setTimeout(done, 0));
    for (const resolve of waiting.get(scenario) ?? []) resolve(reply);
    waiting.delete(scenario);
    await new Promise((done) => setTimeout(done, 0));
  };
  return { engine: { ...engineNow, simulate }, simulate, heard, settle };
};

/** A whole scenario of so many Monte Carlo runs, its own object. */
const runsOf = (runs: number): Scenario => ({ ...felarxFight, runs });

describe('a comparison', () => {
  it('evaluates each build, in the order given', async () => {
    const engine: Engine = {
      ...engineNow,
      evaluate: (scenario): Promise<Reply> => Promise.resolve(failedFor(scenario)),
    };
    const replies = await comparingOn(engine).evaluate(['a', 'b', 'c']);
    expect(replies).toEqual(['a', 'b', 'c'].map(failedFor));
  });

  it('fights one build after another, and a newer comparison stops an older', async () => {
    const { engine, simulate, settle } = makeFights();
    const comparing = comparingOn(engine);
    const older = comparing.simulate(['a', 'b', 'c']);
    expect(simulate.mock.calls.map(([scenario]) => scenario)).toEqual(['a']);
    await settle('a', failedFor('a'));
    expect(simulate.mock.calls.map(([scenario]) => scenario)).toEqual(['a', 'b']);
    const newer = comparing.simulate(['b', 'c']);
    await settle('b', failedFor('b'));
    expect(await older).toBeUndefined();
    await settle('c', failedFor('c'));
    expect(await newer).toEqual([failedFor('b'), failedFor('c')]);
  });

  it('stops where the engine drops one of its fights', async () => {
    const { engine, settle } = makeFights();
    const replies = comparingOn(engine).simulate(['a', 'b']);
    await settle('a');
    expect(await replies).toBeUndefined();
  });

  it('counts the runs of every build’s fight in its progress', async () => {
    const { engine, heard, settle } = makeFights();
    const told: (readonly [number, number])[] = [];
    const [a, b, c] = [runsOf(200), runsOf(200), runsOf(200)];
    const replies = comparingOn(engine).simulate([a, b, c], (done, total) => {
      told.push([done, total]);
    });
    heard.get(a)?.(100, 200);
    await settle(a, failedFor('a'));
    heard.get(b)?.(50, 200);
    await settle(b, failedFor('b'));
    await settle(c, failedFor('c'));
    await replies;
    expect(told).toEqual([
      [100, 600],
      [200, 600],
      [250, 600],
      [400, 600],
      [600, 600],
    ]);
  });

  it('fights no build again whose fight the engine kept', async () => {
    const { engine, simulate, settle } = makeFights();
    const kept = keptFights((scenario, onProgress) => engine.simulate(scenario, onProgress));
    const comparing = comparingOn({ ...engine, simulate: kept.fight });
    const first = comparing.simulate(['a']);
    await settle('a', { status: 'simulated', result: felarxExpected });
    await first;
    const again = comparing.simulate(['a', 'b']);
    await settle('b', failedFor('b'));
    expect(await again).toHaveLength(2);
    expect(simulate.mock.calls.map(([scenario]) => scenario)).toEqual(['a', 'b']);
  });
});
