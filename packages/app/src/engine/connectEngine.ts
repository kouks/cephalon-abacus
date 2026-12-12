import type { Library } from '@abacus/data/load/library';
import { scenarioSchema } from '@abacus/data/schema/scenario';
import type { Progress } from '@abacus/engine';
import { DEFAULT_RUNS } from '@abacus/engine';

import type { Fighter } from './fightPool';
import { fightPool } from './fightPool';
import { keptFights } from './keptFights';
import { latestOnly } from './latestOnly';
import type { Catalog, FightReply, GainsReply, Port, Reply, Request, Response } from './protocol';
import type { Send } from './send';
import { failed, makeSend, unexpected } from './send';

/** The engine, as the rest of the app sees it. */
export type Engine = {
  readonly catalog: () => Promise<Catalog>;
  /** The library the Worker loaded, for the names and items a screen shows. */
  readonly library: () => Promise<Library>;
  /** Undefined if a newer scenario came along first. */
  readonly evaluate: (scenario: unknown) => Promise<Reply | undefined>;
  /** Burst DPS without each of the build's modules. Undefined if a newer scenario came along. */
  readonly gains: (scenario: unknown) => Promise<GainsReply | undefined>;
  /** A fight over time, telling `onProgress` how its runs go. Undefined if a newer one came along. */
  readonly simulate: (scenario: unknown, onProgress?: Progress) => Promise<FightReply | undefined>;
  /** One run of a fight, in full, for the sample run: newer ones replace it, and `simulate`'s go on. */
  readonly sampleRun: (scenario: unknown) => Promise<FightReply | undefined>;
  /** The answer to a fight of this scenario `simulate` keeps, if it fought one: no fight, no wait. */
  readonly keptFight: (scenario: unknown) => FightReply | undefined;
};

const askLibrary = async (send: Send) => {
  const response = await send({ kind: 'library' });
  if (response.kind !== 'library') throw unexpected(response);
  return response.library;
};

/** Asked once and shared: it can't change, and a Worker busy on a fight would keep a screen waiting. */
const libraryFrom = (send: Send) => {
  let asked: Promise<Library> | undefined;
  return () => {
    asked ??= askLibrary(send).catch((error: unknown) => {
      asked = undefined;
      throw error;
    });
    return asked;
  };
};

const gainsFrom = (send: Send) => async (scenario: unknown) => {
  try {
    const response = await send({ kind: 'gains', scenario });
    if (response.kind !== 'gains') throw unexpected(response);
    return response.reply;
  } catch (error) {
    return failed(error);
  }
};

type Fight = { readonly scenario: unknown; readonly onProgress?: Progress | undefined };

const fightFrom =
  (send: Send) =>
  async ({ scenario, onProgress }: Fight): Promise<FightReply> => {
    try {
      const response = await send({ kind: 'simulate', scenario }, onProgress);
      if (response.kind !== 'simulate') throw unexpected(response);
      return response.reply;
    } catch (error) {
      return failed(error);
    }
  };

const fighterFrom =
  (send: Send): Fighter =>
  async (scenario, range) => {
    try {
      const response = await send({ kind: 'runs', scenario, ...range });
      if (response.kind !== 'runs') throw unexpected(response);
      return response.reply;
    } catch (error) {
      return failed(error);
    }
  };

/** The runs of a Monte Carlo fight of them all, for the pool; none for any other fight. */
const pooledRuns = (scenario: unknown) => {
  const parsed = scenarioSchema.safeParse(scenario);
  if (!parsed.success) return undefined;
  const { mode, run, runs = DEFAULT_RUNS } = parsed.data;
  return mode === 'montecarlo' && run === undefined ? runs : undefined;
};

type Ports = () => readonly Port<Response, Request>[];

/** The engine in `port`'s Worker, with Monte Carlo fights on the pool's, or on it alone. */
export const connectEngine = (port: Port<Response, Request>, pool?: Ports): Engine => {
  const send = makeSend(port);

  const catalog = async () => {
    const response = await send({ kind: 'catalog' });
    if (response.kind !== 'catalog') throw unexpected(response);
    return response.catalog;
  };

  const evaluate = async (scenario: unknown): Promise<Reply> => {
    try {
      const response = await send({ kind: 'evaluate', scenario });
      if (response.kind !== 'evaluate') throw unexpected(response);
      return response.reply;
    } catch (error) {
      return failed(error);
    }
  };

  const latestFight = latestOnly(fightFrom(send));
  const latestRun = latestOnly(fightFrom(send));
  const pooled = fightPool(() => (pool?.().map(makeSend) ?? [send]).map(fighterFrom));
  const fights = keptFights((scenario, onProgress) => {
    const runs = pooledRuns(scenario);
    if (runs === undefined) return latestFight({ scenario, onProgress });
    return pooled(scenario, runs, onProgress);
  });
  const runs = keptFights((scenario) => latestRun({ scenario }));

  return {
    catalog,
    library: libraryFrom(send),
    evaluate: latestOnly(evaluate),
    gains: latestOnly(gainsFrom(send)),
    simulate: fights.fight,
    sampleRun: (scenario) => runs.fight(scenario),
    keptFight: fights.kept,
  };
};
