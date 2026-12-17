import { z } from 'zod';

import { damageTypeSchema } from './damageType';
import { itemShape, object, positive, slugSchema } from './primitives';

/** The layers damage goes through, in order (BIBLE §10). */
export const LAYERS = ['overguard', 'shield', 'health'] as const;

export const layerSchema = z.enum(LAYERS);

/** The layers that can break, and stop a hit when they do. Health doesn't break: the enemy dies. */
export const breakableSchema = z.enum(['overguard', 'shield']);

export type Breakable = z.infer<typeof breakableSchema>;

const pairSchema = z
  .tuple([damageTypeSchema, damageTypeSchema])
  .refine(([first, second]) => first !== second, 'Expected two different types')
  .readonly();

/** How a damage type behaves (BIBLE §6, §8, §10): damageTypes.json holds one per type. */
export const damageTypeRuleSchema = object({
  ...itemShape,
  id: damageTypeSchema,
  /** `combined`: a physical type paired with Tau, as Bind is with Impact (BIBLE §6). */
  group: z.enum(['physical', 'primary', 'secondary', 'special', 'combined']),
  /** The two types it combines from: two primaries for a secondary, Impact and Tau for Bind. */
  combinesFrom: pairSchema.exactOptional(),
  /** The status effect it procs. Absent: none. */
  proc: slugSchema.exactOptional(),
  /** The layers it damages, each with a multiplier. A layer that is absent is skipped. */
  layers: z.partialRecord(layerSchema, positive).readonly(),
  bypassArmor: z.boolean(),
}).refine(
  ({ group, combinesFrom }) =>
    (group === 'secondary' || group === 'combined') === (combinesFrom !== undefined),
  {
    path: ['combinesFrom'],
    error: 'Secondaries and combined types, and only they, combine from two types',
  },
);

export type Layer = z.infer<typeof layerSchema>;
export type DamageTypeRule = z.infer<typeof damageTypeRuleSchema>;
