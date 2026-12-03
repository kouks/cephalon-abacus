import type { Attack } from '@abacus/data/schema/attack';

type Beam = NonNullable<Attack['beam']>;

/** How far a beam had ramped up at its last shot, and when that was. */
export type BeamRamp = { readonly at: number; readonly share: number };

/**
 * How far a beam has ramped up at a shot (BIBLE §9): from its start share to all of its damage over
 * its ramp time while it stays on the target, and back toward the start share over its decay time
 * once it has been off longer than its decay delay, as through a reload.
 */
export const rampAt = (beam: Beam, last: BeamRamp | undefined, at: number): number => {
  const start = beam.rampStartPct;
  if (last === undefined) return start;
  const gap = at - last.at;
  if (gap <= beam.decayDelay) return Math.min(last.share + ((1 - start) * gap) / beam.rampTime, 1);
  const off = gap - beam.decayDelay;
  const back = beam.decayTime > 0 ? ((1 - start) * off) / beam.decayTime : 1;
  return Math.max(last.share - back, start);
};
