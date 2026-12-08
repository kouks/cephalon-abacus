import { z } from 'zod';

import { damageTypeSchema } from './damageType';
import { itemShape, nonNegative, object, slugSchema } from './primitives';

/** A faction: what it is weak to, and which faction mods work on it (BIBLE §10). */
export const factionSchema = object({
  ...itemShape,
  /** Damage multipliers by type. Absent types are neutral; 0: it takes none of the type. */
  damageProfile: z.partialRecord(damageTypeSchema, nonNegative).readonly(),
  /** The faction bonuses it takes: Kuva Grineer take Grineer ones. Absent: only universal ones. */
  factionModGroup: slugSchema.exactOptional(),
});

export type Faction = z.infer<typeof factionSchema>;
