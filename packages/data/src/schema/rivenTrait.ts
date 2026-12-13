import { z } from 'zod';

import { RIVEN_STAT_IDS } from '@/riven/rivenStats';

import { gameVersionSchema, object, sourceSchema } from './primitives';

/** The classes a riven's stats roll by: the wiki's Riven Mods page's columns (BIBLE §13). */
export const RIVEN_KINDS = ['rifle', 'shotgun', 'pistol', 'archgun', 'melee'] as const;

export const rivenKindSchema = z.enum(RIVEN_KINDS);

export type RivenKind = z.infer<typeof rivenKindSchema>;

/** A part of a riven's name: "Visi", "Tis". */
const namePart = z.string().regex(/^[A-Z][a-z]+$/, 'Expected a capitalised word, e.g. "Visi"');

/**
 * A riven stat as the wiki's Riven Mods page gives it (ABA-342): the parts of a riven's name it
 * gives, and its base coefficient `b` for each class that can roll it. Its id is `RIVEN_STATS`'.
 */
export const rivenTraitSchema = object({
  id: z.enum(RIVEN_STAT_IDS),
  name: z.string().min(1),
  source: sourceSchema,
  gameVersion: gameVersionSchema,
  /** Its word as a name's prefix or core. Absent: it is never in a name. */
  prefix: namePart.exactOptional(),
  /** Its word as a name's suffix. */
  suffix: namePart.exactOptional(),
  /** `b` by class; a class it is absent for can't roll it. */
  coefficients: z.partialRecord(rivenKindSchema, z.number()).readonly(),
});

export type RivenTrait = z.infer<typeof rivenTraitSchema>;
