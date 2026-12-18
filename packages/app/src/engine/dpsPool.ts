import type { DpsReply } from './protocol';

/** A Worker of the pool: it fights a scenario for its DPS alone. */
export type DpsFighter = (scenario: unknown) => Promise<DpsReply>;

type Job = {
  readonly scenarios: readonly unknown[];
  readonly replies: DpsReply[];
  readonly resolve: (replies: readonly DpsReply[] | undefined) => void;
  /** The next fight no Worker has taken yet. */
  next: number;
  done: number;
};

/**
 * Fights for DPS alone on a pool of Workers (ABA-462), started the first time one is asked for. Each
 * Worker takes the list's next fight as it finishes one, so a build's gains are fought side by side,
 * and the replies come back in the list's order. A problem ends the list at once, its reply alone. A
 * newer list drops the older, which resolves to undefined: each Worker takes the newer's fights once
 * its own is in.
 */
export const dpsPool = (fighters: () => readonly DpsFighter[]) => {
  let job: Job | undefined;
  let idle: DpsFighter[] | undefined;

  const land = (of: Job, index: number, reply: DpsReply) => {
    if (job !== of) return;
    of.replies[index] = reply;
    of.done += 1;
    if (reply.status === 'fought' && of.done < of.scenarios.length) return;
    job = undefined;
    of.resolve(reply.status === 'fought' ? of.replies : [reply]);
  };

  const work = async (fighter: DpsFighter) => {
    for (let of = job; of !== undefined && of.next < of.scenarios.length; of = job) {
      const index = of.next;
      of.next += 1;
      land(of, index, await fighter(of.scenarios[index]));
    }
    idle?.push(fighter);
  };

  return (scenarios: readonly unknown[]) =>
    new Promise<readonly DpsReply[] | undefined>((resolve) => {
      job?.resolve(undefined);
      job = undefined;
      if (scenarios.length === 0) {
        resolve([]);
        return;
      }
      job = { scenarios, replies: [], resolve, next: 0, done: 0 };
      idle ??= [...fighters()];
      for (const fighter of idle.splice(0)) void work(fighter);
    });
};
