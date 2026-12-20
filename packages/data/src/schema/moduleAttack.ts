import { z } from 'zod';

import { attackTriggerSchema } from './attack';
import { attackFlagSchema } from './attackFlag';
import { list, nonNegative, object, positive, slugSchema } from './primitives';

/**
 * An attack a mod gives its weapon: one of the weapon's own (`from`), with these fields in place of
 * its. One with an `id` is beside it (Wild Frenzy's burst); one without takes its place (Sentient
 * Barrage's discharge), and what only that one set off goes with it.
 */
export const moduleAttackSchema = object({
  from: slugSchema,
  id: slugSchema.exactOptional(),
  name: z.string().min(1).exactOptional(),
  trigger: attackTriggerSchema.exactOptional(),
  fireRate: positive.exactOptional(),
  burstCount: z.literal('magazine').exactOptional(),
  burstDelay: nonNegative.exactOptional(),
  throughBodies: z.literal('all').exactOptional(),
  linkedAttacks: list(slugSchema).exactOptional(),
  /** Flags it has besides the attack's own. */
  flags: list(attackFlagSchema).exactOptional(),
});

export type ModuleAttack = z.infer<typeof moduleAttackSchema>;
