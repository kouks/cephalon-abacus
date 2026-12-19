import type { z } from 'zod';

import { nonNegative, object, slugSchema } from './primitives';

/** The player's Warframe as the fight finds it, which some bonuses scale with (BIBLE §13). */
export const playerSchema = object({
  /** Dreadful Killshot's and Necrophagic Vigor's, which scale with it (ABA-523). */
  health: nonNegative.exactOptional(),
  armor: nonNegative.exactOptional(),
  shields: nonNegative.exactOptional(),
  overshields: nonNegative.exactOptional(),
  /** What a cast leaves, which Secondary Surge reads: the max energy unless set apart (ABA-356). */
  energy: nonNegative.exactOptional(),
  /** The Warframe's energy: a fight has it always at its max. */
  maxEnergy: nonNegative.exactOptional(),
});

const TOLERANCE = 1e-9;

/** Where the player's shots land on the enemy (BIBLE §11). */
export const aimSchema = object({
  head: nonNegative,
  body: nonNegative,
  /** The part that the head's share hits. Absent: the head, or else the part that counts as one (a Charger's mouth). */
  weakPoint: slugSchema.exactOptional(),
  /** Metres from the target's body that the shot lands: only an explosion gets to it. Absent: it hits. */
  missBy: nonNegative.exactOptional(),
  /**
   * The share of shots that miss: they hit no one, and their explosions go off `missBy` metres off, or
   * reach no one without it. Absent: none miss, or every one where `missBy` is set (BIBLE §18).
   */
  miss: nonNegative.max(1).exactOptional(),
}).refine(({ head, body }) => Math.abs(head + body - 1) < TOLERANCE, 'head and body add up to 1');

export type Player = z.infer<typeof playerSchema>;
