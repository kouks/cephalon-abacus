import { z } from 'zod';

import { damageMapSchema, damageTypeSchema } from './damageType';
import { list, object, positive } from './primitives';
import { slotSchema } from './weaponClass';

/**
 * The explosion of each enemy its weapon kills, on the enemies around it (BIBLE §13, §18, ABA-640):
 * Acid Shells'. Its rank scales its damage. Or the cloud each leaves, Contagion Cloud's (ABA-642).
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
  /** Seconds it lasts at each rank, dealing its damage as it starts and each second after. Absent: once. */
  lasts: list(positive).exactOptional(),
  /**
   * An ability's: strength scales its damage, range its radius and duration how long it lasts, and
   * nothing of the weapon's does, nor does it make extra hits.
   */
  byAbility: z.literal(true).exactOptional(),
  /** The slots whose weapons' kills deal it twice. */
  doubledFor: list(slotSchema).exactOptional(),
});

export type DeathExplosion = z.infer<typeof deathExplosionSchema>;
