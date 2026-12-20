import { z } from 'zod';

import { attackTriggerSchema, forcedProcSchema } from './attack';
import { attackFlagSchema } from './attackFlag';
import { damageMapSchema } from './damageType';
import { list, nonNegative, object, positive, positiveInt, slugSchema } from './primitives';

/**
 * An attack a mod gives its weapon: one of the weapon's own (`from`), with these fields in place of
 * its. One with an `id` is beside it (Wild Frenzy's burst); one without takes its place (Sentient
 * Barrage's discharge), and what only that one set off goes with it. One with `setOffBy` isn't fired:
 * those attacks set it off, as Nightwatch Napalm's rockets do their napalm (ABA-642).
 */
export const moduleAttackSchema = object({
  from: slugSchema,
  id: slugSchema.exactOptional(),
  name: z.string().min(1).exactOptional(),
  setOffBy: list(slugSchema).exactOptional(),
  damage: damageMapSchema.exactOptional(),
  critChance: nonNegative.exactOptional(),
  statusChance: nonNegative.exactOptional(),
  statusDuration: positive.exactOptional(),
  forcedProcs: list(forcedProcSchema).exactOptional(),
  /** Its radius, as a share of the attack's, with the same damage everywhere. The rank scales it. */
  radiusShare: positive.exactOptional(),
  /** Its hits at max rank, the first as it lands, and the rank scales how many: napalm's, one a second. */
  repeats: object({ count: positiveInt, every: positive }).exactOptional(),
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
