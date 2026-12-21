import type { Library } from '@abacus/data/load/library';
import type { LibraryFile } from '@abacus/data/load/readItems';

import type { Port, Request, Response, UserReply } from './protocol';
import type { Send } from './send';
import { makeSend, unexpected } from './send';

type Listener = (library: Library) => void;

/**
 * The library the Worker loaded, asked once and shared, as a Worker busy on a fight would keep a
 * screen waiting; and the user's files (ABA-351), which replace it. Once the Worker takes them, the
 * library is the new one: `onLoaded` runs, then each listener is told it.
 */
export const libraryOf = (send: Send, onLoaded: (files: readonly LibraryFile[]) => void) => {
  let asked: Promise<Library> | undefined;
  let kept: Library | undefined;
  const listeners = new Set<Listener>();
  const ask = async () => {
    const response = await send({ kind: 'library' });
    if (response.kind !== 'library') throw unexpected(response);
    kept = response.library;
    return kept;
  };
  return {
    library: () => {
      asked ??= ask().catch((error: unknown) => {
        asked = undefined;
        throw error;
      });
      return asked;
    },
    keptLibrary: () => kept,
    onLibrary: (listener: Listener) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    userFiles: async (files: readonly LibraryFile[]): Promise<UserReply> => {
      const response = await send({ kind: 'user', files });
      if (response.kind !== 'user') throw unexpected(response);
      const { reply } = response;
      if (reply.status !== 'loaded') return reply;
      asked = Promise.resolve(reply.library);
      kept = reply.library;
      onLoaded(files);
      for (const listener of listeners) listener(reply.library);
      return reply;
    },
  };
};

type Ports = () => readonly Port<Response, Request>[];

/**
 * The fight pool's Workers, started the first time a fight asks for them, or the main one where
 * there is no pool. Each takes the user's files before anything else, and again when they change.
 */
export const poolOf = (main: Send, pool: Ports | undefined) => {
  let sends: readonly Send[] | undefined;
  let kept: readonly LibraryFile[] = [];
  const tell = (send: Send, files: readonly LibraryFile[]) =>
    void send({ kind: 'user', files }).catch(() => undefined);
  return {
    sends: () => {
      if (sends === undefined) {
        sends = pool?.().map(makeSend) ?? [];
        if (kept.length > 0) for (const send of sends) tell(send, kept);
      }
      return sends.length > 0 ? sends : [main];
    },
    keep: (files: readonly LibraryFile[]) => {
      kept = files;
      for (const send of sends ?? []) tell(send, files);
    },
  };
};
