import { z } from 'zod';

import { damageMapSchema, damageTypeSchema } from './damageType';
import { object, positive } from './primitives';

/**
 * The explosion of each enemy its weapon kills, on the enemies around it (BIBLE §13, §18, ABA-640):
 * Acid Shells'. Its rank scales its damage.
 */
export const deathExplosionSchema = object({
  damage: damageMapSchema,
  /** The share of the dead enemy's max health it deals besides, and as what. Absent: none. */
  health: object({ share: positive, type: damageTypeSchema }).exactOptional(),
  /** Metres around the dead enemy. */
  radius: positive,
  /** The rank scales the radius too: Combustion Beam's 3 m a rank. */
  radiusByRank: z.literal(true).exactOptional(),
  /** Its damage falls in a line to none at its radius. Absent: all of it everywhere. */
  fallsOff: z.literal(true).exactOptional(),
});

export type DeathExplosion = z.infer<typeof deathExplosionSchema>;
