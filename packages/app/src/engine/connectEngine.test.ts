import { describe, expect, it, vi } from 'vitest';

import type { Library } from '@abacus/data/load/library';
import { scenario } from '@abacus/data/testing/fixtures';
import { simulateRuns } from '@abacus/engine';

import { felarxFight } from '@/testing/fight';
import { library as felarxLibrary } from '@/testing/library';

import { connectEngine } from './connectEngine';
import type { Port, Request, Response } from './protocol';

/** A Worker that answers when told to, with a pool of others for Monte Carlo, or none. */
const makeWorker = (pool?: () => readonly Port<Response, Request>[]) => {
  const sent: Request[] = [];
  const listeners = new Map<string, (event: never) => void>();
  const port: Port<Response, Request> = {
    postMessage: (message) => sent.push(message),
    addEventListener: (type: string, listener: (event: never) => void) => {
      listeners.set(type, listener);
    },
  };
  const emit = (type: string, event: object) => listeners.get(type)?.(event as never);
  return {
    sent,
    port,
    engine: connectEngine(port, pool),
    answer: (data: Response) => emit('message', { data }),
    crash: (message: string) => emit('error', { message }),
  };
};

const catalog = { weapons: [], targets: [] };

describe('the bridge', () => {
  it('matches answers to requests, in any order', async () => {
    const { engine, answer, sent } = makeWorker();
    const first = engine.catalog();
    const reply = engine.evaluate({});
    expect(sent.map(({ kind, id }) => [kind, id])).toEqual([
      ['catalog', 1],
      ['evaluate', 2],
    ]);
    answer({ kind: 'evaluate', id: 2, reply: { status: 'invalid', problems: ['no'] } });
    answer({ kind: 'catalog', id: 1, catalog });
    expect(await reply).toEqual({ status: 'invalid', problems: ['no'] });
    expect(await first).toEqual(catalog);
  });

  it('ignores an answer to nothing', async () => {
    const { engine, answer } = makeWorker();
    const first = engine.catalog();
    answer({ kind: 'catalog', id: 7, catalog: { weapons: [], targets: [] } });
    answer({ kind: 'catalog', id: 1, catalog });
    expect(await first).toBe(catalog);
  });

  it('fails what is pending when the Worker crashes', async () => {
    const { engine, crash } = makeWorker();
    const first = engine.catalog();
    const reply = engine.evaluate({});
    crash('The library is broken');
    await expect(first).rejects.toThrow('The library is broken');
    expect(await reply).toEqual({ status: 'failed', message: 'The library is broken' });
  });

  it('refuses an answer of the wrong kind', async () => {
    const { engine, answer } = makeWorker();
    const first = engine.catalog();
    answer({ kind: 'evaluate', id: 1, reply: { status: 'failed', message: '' } });
    await expect(first).rejects.toThrow('Unexpected response: evaluate');
    const reply = engine.evaluate({});
    answer({ kind: 'catalog', id: 2, catalog });
    const message = 'Unexpected response: catalog';
    expect(await reply).toEqual({ status: 'failed', message });
  });

  it('sends only the newest of the scenarios that wait', async () => {
    const { engine, answer, sent } = makeWorker();
    const replies = ['a', 'b', 'c'].map(engine.evaluate);
    answer({ kind: 'evaluate', id: 1, reply: { status: 'failed', message: 'old' } });
    expect(await replies[0]).toBeUndefined();
    expect(sent.map((request) => 'scenario' in request && request.scenario)).toEqual(['a', 'c']);
    answer({ kind: 'evaluate', id: 2, reply: { status: 'failed', message: 'new' } });
    expect(await replies[2]).toEqual({ status: 'failed', message: 'new' });
  });

  it('tells a fight’s progress to its listener, then its reply', async () => {
    const { engine, answer, sent } = makeWorker();
    const heard: (readonly [number, number])[] = [];
    const reply = engine.simulate('fight', (done, total) => heard.push([done, total]));
    expect(sent).toEqual([{ kind: 'simulate', id: 1, scenario: 'fight' }]);
    answer({ kind: 'progress', id: 1, done: 1, total: 2 });
    answer({ kind: 'progress', id: 9, done: 5, total: 5 });
    answer({ kind: 'progress', id: 1, done: 2, total: 2 });
    answer({ kind: 'simulate', id: 1, reply: { status: 'failed', message: 'lost' } });
    expect(await reply).toEqual({ status: 'failed', message: 'lost' });
    expect(heard).toEqual([
      [1, 2],
      [2, 2],
    ]);
  });

  it('fights a sample run beside a fight, neither replacing the other', async () => {
    const { engine, answer, sent } = makeWorker();
    const fight = engine.simulate('fight');
    const run = engine.sampleRun('run');
    expect(sent).toEqual([
      { kind: 'simulate', id: 1, scenario: 'fight' },
      { kind: 'simulate', id: 2, scenario: 'run' },
    ]);
    answer({ kind: 'simulate', id: 2, reply: { status: 'failed', message: 'run' } });
    answer({ kind: 'simulate', id: 1, reply: { status: 'failed', message: 'fight' } });
    expect(await run).toEqual({ status: 'failed', message: 'run' });
    expect(await fight).toEqual({ status: 'failed', message: 'fight' });
  });

  it('asks for the library once, and again only after it failed', async () => {
    const { engine, answer, sent } = makeWorker();
    const library: unknown = { weapons: new Map() };
    const broken = engine.library();
    answer({ kind: 'catalog', id: 1, catalog });
    await expect(broken).rejects.toThrow('Unexpected response: catalog');
    const first = engine.library();
    expect(engine.library()).toBe(first);
    expect(engine.keptLibrary()).toBeUndefined();
    answer({ kind: 'library', id: 2, library: library as Library });
    expect(await first).toBe(library);
    expect(engine.keptLibrary()).toBe(library);
    expect(sent.map(({ kind }) => kind)).toEqual(['library', 'library']);
  });

  it('refuses an answer to a fight of the wrong kind', async () => {
    const { engine, answer } = makeWorker();
    const reply = engine.simulate('fight');
    answer({ kind: 'evaluate', id: 1, reply: { status: 'failed', message: '' } });
    expect(await reply).toEqual({ status: 'failed', message: 'Unexpected response: evaluate' });
  });

  it('fights Monte Carlo of every run in batches on the pool, and any other fight on its own', () => {
    const fighter = makeWorker();
    const { engine, sent } = makeWorker(() => [fighter.port]);
    const montecarlo = { ...scenario, mode: 'montecarlo', runs: 51 };
    void engine.simulate({ ...montecarlo, mode: 'expected' });
    void engine.sampleRun({ ...montecarlo, run: 2 });
    void engine.simulate(montecarlo);
    expect(sent.map(({ kind }) => kind)).toEqual(['simulate', 'simulate']);
    expect(fighter.sent).toEqual([
      { kind: 'runs', id: 1, scenario: montecarlo, from: 0, to: 1 },
      { kind: 'runs', id: 2, scenario: montecarlo, from: 1, to: 2 },
    ]);
  });
});

it('fights 50 runs or fewer in batches on its own, and starts no pool for them (ABA-337)', async () => {
  let started = 0;
  const { engine, sent, answer } = makeWorker(() => {
    started += 1;
    return [makeWorker().port];
  });
  const few = { ...felarxFight, runs: 50 };
  void engine.simulate(few);
  void engine.evaluate(few);
  expect(sent.map(({ kind }) => kind)).toEqual(['runs', 'runs', 'evaluate']);
  expect(started).toBe(0);
  // What is asked meanwhile waits for the batches in flight, not for the whole fight.
  const part = simulateRuns(few, felarxLibrary, { from: 0, to: 1 });
  answer({ kind: 'runs', id: 1, reply: { status: 'ran', part } });
  await vi.waitFor(() => {
    expect(sent.map(({ kind }) => kind)).toEqual(['runs', 'runs', 'evaluate', 'runs']);
  });
});

describe('the user’s items (ABA-351)', () => {
  const files = [{ path: 'user/mods/mods.json', text: '{}' }];
  const library: unknown = { weapons: new Map() };
  const loaded = { status: 'loaded', library: library as Library } as const;

  it('replace the library once the Worker takes them, and each listener is told', async () => {
    const { engine, answer, sent } = makeWorker();
    const heard: unknown[] = [];
    const stop = engine.onLibrary((next) => heard.push(next));
    const reply = engine.userFiles(files);
    expect(sent).toEqual([{ kind: 'user', id: 1, files }]);
    answer({ kind: 'user', id: 1, reply: loaded });
    expect(await reply).toEqual(loaded);
    expect(await engine.library()).toBe(library);
    expect(engine.keptLibrary()).toBe(library);
    expect(heard).toEqual([library]);
    stop();
    const again = engine.userFiles([]);
    answer({ kind: 'user', id: 2, reply: loaded });
    await again;
    expect(heard).toHaveLength(1);
    expect(sent.map(({ kind }) => kind)).toEqual(['user', 'user']);
  });

  it('change nothing where the Worker refuses them', async () => {
    const { engine, answer } = makeWorker();
    const heard: unknown[] = [];
    engine.onLibrary((next) => heard.push(next));
    const reply = engine.userFiles(files);
    answer({ kind: 'user', id: 1, reply: { status: 'invalid', errors: ['bad'] } });
    expect(await reply).toEqual({ status: 'invalid', errors: ['bad'] });
    expect(heard).toEqual([]);
  });

  it('forget the fights the engine kept, as they may change one', async () => {
    const { engine, answer } = makeWorker();
    const fight = engine.simulate('fight');
    const result: unknown = { runs: [] };
    answer({ kind: 'simulate', id: 1, reply: { status: 'simulated', result: result as never } });
    await fight;
    expect(engine.keptFight('fight')).toBeDefined();
    const reply = engine.userFiles(files);
    answer({ kind: 'user', id: 2, reply: loaded });
    await reply;
    expect(engine.keptFight('fight')).toBeUndefined();
  });

  it('go to each of the pool’s Workers before its first fight, and again when they change', async () => {
    const fighter = makeWorker();
    const { engine, answer } = makeWorker(() => [fighter.port]);
    const reply = engine.userFiles(files);
    answer({ kind: 'user', id: 1, reply: loaded });
    await reply;
    void engine.simulate({ ...scenario, mode: 'montecarlo', runs: 51 });
    const fewer = engine.userFiles([]);
    answer({ kind: 'user', id: 2, reply: loaded });
    await fewer;
    expect(
      fighter.sent.map((request) => [request.kind, 'files' in request && request.files]),
    ).toEqual([
      ['user', files],
      ['runs', false],
      ['runs', false],
      ['user', []],
    ]);
  });
});
