import type { Library } from '@abacus/data/load/library';
import type { LibraryFile } from '@abacus/data/load/readItems';
import type { Result, RunsResult, SimulationResult } from '@abacus/engine';

export type Named = { readonly id: string; readonly name: string };

/** What can be picked. */
export type Catalog = {
  readonly weapons: readonly (Named & {
    /** The modules that fit it. */
    readonly modules: readonly Named[];
  })[];
  /** What can be shot at. */
  readonly targets: readonly Named[];
};

/** What is wrong with the scenario, or what went wrong. */
export type Problem =
  | { readonly status: 'invalid'; readonly problems: readonly string[] }
  | { readonly status: 'failed'; readonly message: string };

/** The answer to a scenario: a result, or a problem. */
export type Reply = { readonly status: 'evaluated'; readonly result: Result } | Problem;

/** The answer to a scenario's fight over time: what happened, or a problem. */
export type FightReply =
  { readonly status: 'simulated'; readonly result: SimulationResult } | Problem;

/** A range of a Monte Carlo fight's runs, for the pool to merge (ABA-323), or a problem. */
export type RunsReply = { readonly status: 'ran'; readonly part: RunsResult } | Problem;

/** The build's burst DPS, and without each of its modules, in the order the build lists them. */
export type GainsReply =
  | { readonly status: 'gained'; readonly burst: number; readonly bursts: readonly number[] }
  | Problem;

/** The library with the user's items (ABA-351), or why it can't take them: `loadLibrary`'s errors. */
export type UserReply =
  | { readonly status: 'loaded'; readonly library: Library }
  | { readonly status: 'invalid'; readonly errors: readonly string[] };

/** What a Worker answers from its library, which a `user` request replaces. */
export type LibraryRequest =
  | { readonly kind: 'catalog'; readonly id: number }
  | { readonly kind: 'library'; readonly id: number }
  | {
      readonly kind: 'evaluate' | 'simulate' | 'gains';
      readonly id: number;
      readonly scenario: unknown;
    }
  | {
      readonly kind: 'runs';
      readonly id: number;
      readonly scenario: unknown;
      readonly from: number;
      readonly to: number;
    };

export type Request =
  | LibraryRequest
  /** The user's library files, loaded with the library's in place of those before. */
  | { readonly kind: 'user'; readonly id: number; readonly files: readonly LibraryFile[] };

export type Response =
  | { readonly kind: 'catalog'; readonly id: number; readonly catalog: Catalog }
  /** The library itself, which a structured clone carries, Maps and all. */
  | { readonly kind: 'library'; readonly id: number; readonly library: Library }
  | { readonly kind: 'evaluate'; readonly id: number; readonly reply: Reply }
  | { readonly kind: 'simulate'; readonly id: number; readonly reply: FightReply }
  | { readonly kind: 'gains'; readonly id: number; readonly reply: GainsReply }
  | { readonly kind: 'runs'; readonly id: number; readonly reply: RunsReply }
  | { readonly kind: 'user'; readonly id: number; readonly reply: UserReply }
  /** How many of a fight's Monte Carlo runs are done, before its reply. */
  | {
      readonly kind: 'progress';
      readonly id: number;
      readonly done: number;
      readonly total: number;
    };

/** One end of a channel: a Worker as the page sees it, or the page as the Worker does. */
export type Port<Incoming, Outgoing> = {
  readonly postMessage: (message: Outgoing) => void;
  readonly addEventListener: {
    (type: 'message', listener: (event: MessageEvent<Incoming>) => void): void;
    (type: 'error', listener: (event: ErrorEvent) => void): void;
  };
};
