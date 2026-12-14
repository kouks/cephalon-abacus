import type { Scenario } from '@abacus/data/schema/scenario';

/** How many runs of a scenario's fight are done, and of how many, where not its own (ABA-408). */
type Done = { readonly scenario: Scenario; readonly done: number; readonly of?: number };

/**
 * The current fight's runs done, kept outside React's state: what reads it renders again as runs
 * come in, not the whole build screen (ABA-333).
 */
export type FightProgress = {
  readonly get: () => Done | undefined;
  readonly set: (next: Done) => void;
  readonly subscribe: (listener: () => void) => () => void;
};

export const fightProgress = (start?: Done): FightProgress => {
  let current = start;
  const listeners = new Set<() => void>();
  return {
    get: () => current,
    set: (next) => {
      current = next;
      for (const listener of listeners) listener();
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
};

/** Runs done of this scenario's fight: none before the first, 0 while an older fight's are all there is. */
export const doneOf = (progress: Done | undefined, scenario: Scenario) => {
  if (progress === undefined) return undefined;
  return progress.scenario === scenario ? progress.done : 0;
};
