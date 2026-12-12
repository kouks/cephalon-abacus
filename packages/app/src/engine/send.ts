import type { Progress } from '@abacus/engine';

import type { Port, Request, Response } from './protocol';

export type Final = Exclude<Response, { readonly kind: 'progress' }>;

type Pending = {
  readonly resolve: (response: Final) => void;
  readonly reject: (error: Error) => void;
  readonly onProgress?: Progress | undefined;
};

/** A request without its id, which `send` gives it. */
type Body = Request extends infer Each ? (Each extends Request ? Omit<Each, 'id'> : never) : never;

/** Sends requests to a Worker and matches each response to its own. */
export const makeSend = (port: Port<Response, Request>) => {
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

export type Send = ReturnType<typeof makeSend>;

export const unexpected = ({ kind }: Response) => new Error(`Unexpected response: ${kind}`);

export const failed = (error: unknown) =>
  ({ status: 'failed', message: error instanceof Error ? error.message : String(error) }) as const;
