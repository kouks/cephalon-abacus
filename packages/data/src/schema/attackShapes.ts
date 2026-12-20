import { z } from 'zod';

import { nonNegative, object, positive, positiveInt } from './primitives';

/** A spooling trigger's climb to its full fire rate. */
export const spoolSchema = object({
  shotsToMax: positiveInt,
  /** Share of the full fire rate on the first shot. Absent until someone measures it. */
  startRate: positive.exactOptional(),
  /** What each shot adds to that share, up to all of it (the wiki's Soma Prime: 30%, T-59). */
  perShot: positive.exactOptional(),
});

/** Metres, and the share of the damage that is left at the end. */
export const falloffSchema = object({
  start: nonNegative,
  end: positive,
  minPct: nonNegative.max(1),
}).refine(({ start, end }) => start < end, 'Falloff ends further away than it starts');

/** Shares of the damage at the centre and left at the radius; losRequired absent where unknown. */
export const aoeSchema = object({
  radius: positive,
  centerPct: positive,
  edgePct: nonNegative,
  losRequired: z.boolean().exactOptional(),
  /**
   * How it falls to its edge. Absent: as a power, as guns' explosions do (T-28 to T-35). `linear`:
   * in a straight line, as slams do (the wiki's Melee page, T-79).
   */
  curve: z.literal('linear').exactOptional(),
}).refine(
  ({ centerPct, edgePct }) => edgePct <= centerPct,
  'An explosion is no stronger at its radius than in its centre',
);

/**
 * How many more enemies than its target it sends a shot or beam of their own at, the nearest its aim,
 * within its range and `angle` degrees of it where it has one: the Boar form's beams, and the Tenet
 * Diplos's lock-on, which `spends` the shot's ammo again on each (their pages, BIBLE §18).
 */
const locksOnSchema = object({
  targets: positiveInt,
  angle: positive.exactOptional(),
  spends: z.literal(true).exactOptional(),
});

/**
 * A volley it fires each time `kills` of the firing mode's kills fill its gauge, a shot at each of up
 * to `targets` enemies within `range` metres: the Sepulcrum's lock-on missiles (its page, ABA-645).
 */
const volleySchema = object({ kills: positiveInt, targets: positiveInt, range: positive });

/** What sends an attack at enemies besides its target. */
export const othersShape = {
  locksOn: locksOnSchema.exactOptional(),
  volley: volleySchema.exactOptional(),
};

export const beamSchema = object({
  rampStartPct: positive,
  rampTime: positive,
  decayDelay: nonNegative,
  decayTime: nonNegative,
  /** How many of its beams multishot bonuses don't multiply: one of the Phage's 7 (T-138). */
  unmultiplied: positiveInt.exactOptional(),
  /**
   * Metres around the last enemy it hits that the beam strikes too, in full but for the build's
   * multishot: a flamethrower's blast, the Torid's form (BIBLE §18).
   */
  radius: positive.exactOptional(),
  /**
   * The enemies its beam chains to past its target, within `range` metres of the target, or of the
   * one before where it `hops`, each at `share` of the beam's damage, or of the one before's
   * (BIBLE §18).
   */
  chain: object({
    targets: positiveInt,
    range: positive,
    share: positive,
    hops: z.literal(true).exactOptional(),
  }).exactOptional(),
});
