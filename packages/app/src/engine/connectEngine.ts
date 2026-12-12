import type { Library } from '@abacus/data/load/library';
import type { Progress } from '@abacus/engine';

import { keptFights } from './keptFights';
import { latestOnly } from './latestOnly';
import type { Catalog, FightReply, GainsReply, Port, Reply, Request, Response } from './protocol';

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

type Final = Exclude<Response, { readonly kind: 'progress' }>;

type Pending = {
  readonly resolve: (response: Final) => void;
  readonly reject: (error: Error) => void;
  readonly onProgress?: Progress | undefined;
};

type Body =
  | { readonly kind: 'catalog' }
  | { readonly kind: 'library' }
  | { readonly kind: 'evaluate' | 'simulate' | 'gains'; readonly scenario: unknown };

/** Sends requests and matches each response to its own. */
const makeSend = (port: Port<Response, Request>) => {
  const pending = new Map<number, Pending>();
  let lastId = 0;

  port.addEventListener('message', ({ data }) => {
    if (data.kind === 'progress') {
      pending.get(data.id)?.onProgress?.(data.done, data.total);
      return;
    }
    pending.get(data.id)?.resolve(data);
    pending.delete(data.id);
  });
  port.addEventListener('error', ({ message }) => {
    for (const { reject } of pending.values()) reject(new Error(message));
    pending.clear();
  });

  return (body: Body, onProgress?: Progress) =>
    new Promise<Final>((resolve, reject) => {
      lastId += 1;
      pending.set(lastId, { resolve, reject, onProgress });
      port.postMessage({ ...body, id: lastId });
    });
};

const unexpected = ({ kind }: Response) => new Error(`Unexpected response: ${kind}`);

type Send = ReturnType<typeof makeSend>;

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

const failed = (error: unknown) =>
  ({ status: 'failed', message: error instanceof Error ? error.message : String(error) }) as const;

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

export const connectEngine = (port: Port<Response, Request>): Engine => {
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
  const fights = keptFights((scenario, onProgress) => latestFight({ scenario, onProgress }));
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
