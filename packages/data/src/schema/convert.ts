import { z } from 'zod';

import { damageTypeSchema } from './damageType';
import { TAGS } from './effect';
import { object, slugSchema } from './primitives';

/**
 * Damage a module, or an Incarnon form, turns into an element on the attacks it reaches (BIBLE §6, ABA-544). `base`: the
 * attack's own, before any mods, so the mods of those types reach none of it, and it combines with
 * the elemental mods as an innate element does (Chromatic Blade's page). `modded`: after their mods,
 * an element that combines with none (Reactive Storm's page: Impact mods still raise it). Ruvox's
 * form's `to` is Puncture, at `base` (ABA-485).
 */
export const convertSchema = object({
  from: z.array(damageTypeSchema).min(1).readonly(),
  /** The element, or by the faction the enemy counts as, the one it is weak to: none for others. */
  to: z.union([damageTypeSchema, z.record(slugSchema, damageTypeSchema).readonly()]),
  at: z.enum(['base', 'modded']),
  /** The attacks it reaches, by tag: Chromatic Blade's leaves out Exalted Blade's slams. */
  filter: object(TAGS).exactOptional(),
});

export type Convert = z.infer<typeof convertSchema>;
