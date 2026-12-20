import type { Source } from '@/build/types';

/**
 * A swap to the Incarnon form or back (BIBLE §14): when it started and ended, a gun's as long as the
 * form's reload, a melee form's at once.
 */
export type Swap = { readonly at: number; readonly until: number; readonly toForm: boolean };

/** A refill that came up in a fight: how many times, a share in expected value. */
export type Refilled = {
  readonly at: number;
  readonly source: Source;
  readonly times: number;
  /** The rounds it put back each time. Absent: a full magazine. */
  readonly rounds?: number;
};

/** What a fight's handlers mark as it goes, beside the hits and ticks. */
export type Marks = {
  /** When an Incarnon gun swapped, and whether to its form. */
  readonly swaps: Swap[];
  /** Each refill of the magazine that came up (ABA-559). */
  readonly refilled: Refilled[];
};
