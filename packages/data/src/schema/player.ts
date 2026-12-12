import type { z } from 'zod';

import { nonNegative, object, slugSchema } from './primitives';

/** The player's Warframe as the fight finds it, which some bonuses scale with (BIBLE §13). */
export const playerSchema = object({
  armor: nonNegative.exactOptional(),
  shields: nonNegative.exactOptional(),
  overshields: nonNegative.exactOptional(),
  energy: nonNegative.exactOptional(),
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
}).refine(({ head, body }) => Math.abs(head + body - 1) < TOLERANCE, 'head and body add up to 1');

export type Player = z.infer<typeof playerSchema>;
