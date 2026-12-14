import type { Library } from '@abacus/data/load/library';
import type { LibraryFile } from '@abacus/data/load/readItems';
import { scenarioSchema } from '@abacus/data/schema/scenario';
import type { Progress } from '@abacus/engine';
import { DEFAULT_RUNS } from '@abacus/engine';

import type { Fighter } from './fightPool';
import { fightPool } from './fightPool';
import { keptFights } from './keptFights';
import { latestOnly } from './latestOnly';
import { libraryOf, poolOf } from './libraryOf';
import type {
  Catalog,
  FightReply,
  GainsReply,
  Port,
  Reply,
  Request,
  Response,
  UserReply,
} from './protocol';
import type { Send } from './send';
import { failed, makeSend, unexpected } from './send';

/** The engine, as the rest of the app sees it. */
export type Engine = {
  readonly catalog: () => Promise<Catalog>;
  /** The library the Worker loaded, for the names and items a screen shows. */
  readonly library: () => Promise<Library>;
  /** Tells `listener` each library the user's files make, until the returned function is called. */
  readonly onLibrary: (listener: (library: Library) => void) => () => void;
  /** Loads the user's files with the library's (ABA-351), in place of those before, or says why not. */
  readonly userFiles: (files: readonly LibraryFile[]) => Promise<UserReply>;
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

const evaluateFrom =
  (send: Send) =>
  async (scenario: unknown): Promise<Reply> => {
    try {
      const response = await send({ kind: 'evaluate', scenario });
      if (response.kind !== 'evaluate') throw unexpected(response);
      return response.reply;
    } catch (error) {
      return failed(error);
    }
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

/** Runs a fight on the one Worker gets through before the pool would have started (ABA-337). */
const FEW_RUNS = 50;

/** The runs of a Monte Carlo fight of them all, fought in batches; none for any other fight. */
const batchedRuns = (scenario: unknown) => {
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

  const latestFight = latestOnly(fightFrom(send));
  const latestRun = latestOnly(fightFrom(send));
  const workers = poolOf(send, pool);
  const pooled = fightPool(() => workers.sends().map(fighterFrom));
  // A few runs in batches on the one Worker, so what is asked of it meanwhile waits a batch at most.
  const alone = fightPool(() => [fighterFrom(send)]);
  const fights = keptFights((scenario, onProgress) => {
    const runs = batchedRuns(scenario);
    if (runs === undefined) return latestFight({ scenario, onProgress });
    return (runs > FEW_RUNS ? pooled : alone)(scenario, runs, onProgress);
  });
  const runs = keptFights((scenario) => latestRun({ scenario }));
  const library = libraryOf(send, (files) => {
    workers.keep(files);
    fights.forget();
    runs.forget();
  });

  return {
    catalog,
    ...library,
    evaluate: latestOnly(evaluateFrom(send)),
    gains: latestOnly(gainsFrom(send)),
    simulate: fights.fight,
    sampleRun: (scenario) => runs.fight(scenario),
    keptFight: fights.kept,
  };
};
