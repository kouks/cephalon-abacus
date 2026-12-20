import type { HitTrace, TickTrace } from '@/trace/hitTrace';
import type { Fought } from '@/timeline/fight';
import type { Swap } from '@/timeline/marks';
import type { Series } from '@/timeline/series';
import { damageOf, sampleTraces, seriesOf, tickDamageOf } from '@/timeline/series';

import type { Run } from './spread';

/** What one fight did (BIBLE §9). */
export type Body = {
  /** Seconds until the enemy died, or every enemy of a group. Absent: one lived through the fight. */
  readonly timeToKill?: number;
  /**
   * How long the fight lasted: until the enemy died, but never less than its first shot (ABA-643), or
   * the scenario's duration.
   */
  readonly lasted: number;
  /** What the hits dealt, all told, as `evaluate` counts a shot; in a group, overkill out. */
  readonly direct: number;
  /** What the procs' ticks dealt, all told, each on the enemy as it was then (BIBLE §8); in a group, overkill out. */
  readonly dot: number;
  readonly series: Series;
  /** Hits of the fight, as many as are kept (MOST_TRACES), evenly spread; every one of a named run. */
  readonly trace: readonly HitTrace[];
  /** Its ticks, as many as are kept, evenly spread; every one of a named run. */
  readonly ticks: readonly TickTrace[];
  /** When an Incarnon gun swapped to its form, and back (BIBLE §14). Absent: it never did. */
  readonly swaps?: readonly Swap[];
  /** How many of a group's enemies died (BIBLE §18). Absent: one enemy. */
  readonly died?: number;
};

const diedOf = ({ foes }: NonNullable<Fought['group']>) => ({
  died: foes.filter(({ diedAt }) => diedAt !== undefined).length,
});

/** A hit's trace, with how much of a hit it is, and how much of it landed, where that is less than all. */
const tracedOf = ({ hit, amount, kept }: Fought['hits'][number]) =>
  amount === 1 && kept === undefined
    ? hit.trace
    : { ...hit.trace, ...(amount !== 1 && { share: amount }), ...(kept !== undefined && { kept }) };

/** Every trace, or as many as are kept. */
type Tracing = { readonly duration: number; readonly isFull: boolean };

/** What a fight dealt, and how long it lasted: all its DPS is worked out from. */
export type Totals = Pick<Body, 'timeToKill' | 'lasted' | 'direct' | 'dot'>;

const lastedOf = ({ diedAt, firstShotEnds }: Fought, duration: number) =>
  diedAt === undefined ? duration : Math.min(Math.max(diedAt, firstShotEnds), duration);

/** What a fight dealt, until the enemy died, or every enemy of a group, or the duration was up. */
export const totalsOf = (fought: Fought, duration: number): Totals => ({
  ...(fought.diedAt === undefined ? {} : { timeToKill: fought.diedAt }),
  lasted: lastedOf(fought, duration),
  direct: fought.hits.reduce((sum, hit) => sum + damageOf(hit), 0),
  dot: fought.ticks.reduce((sum, tick) => sum + tickDamageOf(tick), 0),
});

/** What one fight did, until the enemy died or the duration was up. */
export const bodyOf = (fought: Fought, { duration, isFull }: Tracing): Body => {
  const { hits, ticks, swaps } = fought;
  const totals = totalsOf(fought, duration);
  const kept = <Trace>(traces: readonly Trace[]) => (isFull ? traces : sampleTraces(traces));
  return {
    ...totals,
    series: seriesOf(fought, totals.lasted),
    trace: kept(hits.map(tracedOf)),
    ticks: kept(ticks),
    ...(swaps.length === 0 ? {} : { swaps }),
    ...(fought.group && diedOf(fought.group)),
  };
};

/** One run, as the spread counts it. */
export const runOf = ({ direct, dot, lasted, timeToKill, died }: Body): Run => ({
  damage: direct + dot,
  lasted,
  ...(timeToKill === undefined ? {} : { timeToKill }),
  ...(died === undefined ? {} : { died }),
});
