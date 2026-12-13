import type { Progress } from '@abacus/engine';

import type { FightReply } from './protocol';

/** The fights kept, the oldest used dropped first (ABA-299). */
const MOST = 20;

type Fight = (scenario: unknown, onProgress?: Progress) => Promise<FightReply | undefined>;

/**
 * A fight whose answers are kept by scenario, as the engine is deterministic: the same scenario
 * fights the same, so it isn't fought again. `kept` looks one up without fighting, and `forget`
 * drops them all, as the user's items change the library (ABA-351). A kept fight's progress is told
 * as done, at once.
 */
export const keptFights = (fight: Fight) => {
  const kept = new Map<string, FightReply>();
  const keptOf = (scenario: unknown) => {
    const key = JSON.stringify(scenario);
    const reply = kept.get(key);
    // Used again: it goes to the end, where the newest are.
    if (reply !== undefined) kept.delete(key);
    if (reply !== undefined) kept.set(key, reply);
    return reply;
  };
  const keep = (scenario: unknown, reply: FightReply) => {
    kept.set(JSON.stringify(scenario), reply);
    const [oldest] = kept.keys();
    if (kept.size > MOST && oldest !== undefined) kept.delete(oldest);
  };
  const fightKept: Fight = async (scenario, onProgress) => {
    const hit = keptOf(scenario);
    if (hit?.status === 'simulated') {
      const runs = hit.result.spread?.runs;
      if (runs !== undefined) onProgress?.(runs, runs);
      return hit;
    }
    const reply = await fight(scenario, onProgress);
    if (reply?.status === 'simulated') keep(scenario, reply);
    return reply;
  };
  return { fight: fightKept, kept: keptOf, forget: () => kept.clear() };
};
