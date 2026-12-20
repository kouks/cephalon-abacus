import { z } from 'zod';

import { attackTriggerSchema, forcedProcSchema } from './attack';
import { convertSchema } from './convert';
import { bucketNameSchema, effectSchema, spawnInstanceSchema } from './effect';
import { enemyFlagSchema } from './enemy';
import { checkSharedStacks } from './sharedStacks';
import {
  hookRefSchema,
  itemShape,
  list,
  nonNegative,
  nonNegativeInt,
  object,
  positive,
  slugSchema,
} from './primitives';
import { shardSchema } from './shard';
import { compatTagSchema, slotSchema, weaponClassSchema } from './weaponClass';

const rankSchema = object({
  max: nonNegativeInt,
  /**
   * How values grow: "linear" is value × (rank + 1) / (max + 1). Otherwise the share of the
   * max-rank value at each rank, from rank 0 to max.
   */
  perRank: z.union([z.literal('linear'), list(nonNegative)], {
    error: 'Expected "linear", or one share per rank',
  }),
}).refine(({ max, perRank }) => perRank === 'linear' || perRank.length === max + 1, {
  path: ['perRank'],
  error: 'Expected one share for each rank from 0 to max',
});

const compatSchema = object({
  slots: z.array(slotSchema).min(1).readonly(),
  classes: list(weaponClassSchema).exactOptional(),
  tags: list(compatTagSchema).exactOptional(),
  /** The weapon families it fits, by a weapon's `family`: a riven fits its weapon and its variants. */
  families: list(slugSchema).exactOptional(),
  /** The weapons it fits, by id, where its page names fewer than a family: Gilded Truth's Burston Prime. */
  weapons: list(slugSchema).exactOptional(),
  /** The weapons of those it would fit that its page says it doesn't: Split Flights' Lenz. */
  exceptWeapons: list(slugSchema).exactOptional(),
  /** The triggers every attack its weapon fires must have: the Cannonades' semi-auto (their pages). */
  triggers: list(attackTriggerSchema).exactOptional(),
  /** The least base magazine its weapon must have, whatever mods make it: Synth Charge's 6. */
  minMagazine: positive.exactOptional(),
  /** The weapons that take it with a smaller one, as the game lets them: Synth Charge's Kulstar. */
  anyMagazine: list(slugSchema).exactOptional(),
});

/** A mod's or a slot's polarity. A universal slot takes every mod at half its drain (Gotva Prime). */
export const polaritySchema = z.enum([
  'madurai',
  'naramon',
  'vazarin',
  'zenurik',
  'unairu',
  'penjaga',
  'umbra',
  'universal',
]);

export type Polarity = z.infer<typeof polaritySchema>;

/** A bundle of effects: a mod, an arcane, a buff, a debuff… (BIBLE §15). */
export const moduleSchema = object({
  ...itemShape,
  kind: z.enum([
    'mod',
    'arcane',
    'buff',
    'shard',
    'companion',
    'aura',
    'riven',
    'enemyDebuff',
    'mission',
    /** A choice of an Incarnon evolution, on the weapon (BIBLE §14). */
    'evolution',
  ]),
  rank: rankSchema.exactOptional(),
  /** Its rarity in the game, which with its family sets its card's look. */
  rarity: z.enum(['common', 'uncommon', 'rare', 'legendary']).exactOptional(),
  /** The mods whose cards look their own (the wiki's `Class`). */
  family: z.enum(['amalgam', 'archon', 'galvanized', 'peculiar', 'requiem']).exactOptional(),
  /** Capacity it takes at rank 0, and one more a rank; an aura's is negative, the capacity it gives. */
  drain: z.number().int().exactOptional(),
  /** Absent: none, so it costs the same in every slot. */
  polarity: polaritySchema.exactOptional(),
  /** What its card says at max rank, a line each, as the wiki writes it. */
  description: list(z.string().min(1)).exactOptional(),
  /** It fits the exilus slot. */
  exilus: z.literal(true).exactOptional(),
  compat: compatSchema,
  /** Modules of one group exclude each other, e.g. Serration and Amalgam Serration. */
  exclusiveGroup: slugSchema.exactOptional(),
  /** An Archon Shard's colour, and whether it is Tauforged. */
  shard: shardSchema.exactOptional(),
  /** The mod set it is a piece of (sets/). */
  set: slugSchema.exactOptional(),
  effects: list(effectSchema),
  /** Buckets nothing may change while this is equipped. Acuity locks multishot. */
  locks: list(bucketNameSchema).exactOptional(),
  spawns: list(spawnInstanceSchema).exactOptional(),
  /**
   * Status stacks it puts on the enemy for each proc of a status the weapon inflicts (BIBLE §13):
   * Secondary Cryogenic's 3 Cold (freeze) for each Puncture (weakened). Scaled by rank. `reach`:
   * the metres around that enemy within which every other enemy gets them too, Cryogenic's 15 (§18).
   */
  inflicts: list(
    object({
      onProc: slugSchema,
      status: slugSchema,
      count: positive,
      reach: positive.exactOptional(),
    }),
  ).exactOptional(),
  /**
   * Statuses it forces on every hit of the attacks it reaches, beside their own procs (BIBLE §8):
   * Valence Formation's element (ABA-545).
   */
  forcedProcs: list(forcedProcSchema).exactOptional(),
  /** Damage it turns into an element on the attacks it reaches: Chromatic Blade's (ABA-544). */
  converts: convertSchema.exactOptional(),
  /** The player casts it in place of a reload, where the build says so: Resupply, Blood Forge. */
  reloadsByCast: z.literal(true).exactOptional(),
  hooks: list(hookRefSchema).exactOptional(),
  /**
   * A mission modifier's enemies, by their flags: Entropic Eximus's own reduction is an Eximus's,
   * and a Guardian Eximus's ward goes on any ally but a boss (ABA-246). Absent: any.
   */
  enemies: object({
    with: list(enemyFlagSchema).exactOptional(),
    without: list(enemyFlagSchema).exactOptional(),
  }).exactOptional(),
}).superRefine(({ effects, rank }, context) => {
  checkSharedStacks(effects, context);
  effects.forEach(({ perRank }, index) => {
    if (perRank !== undefined && perRank.length !== (rank?.max ?? -1) + 1)
      context.addIssue({
        code: 'custom',
        path: ['effects', index, 'perRank'],
        message: 'Expected one share for each of its module’s ranks, from 0 to max',
      });
  });
});

export type Module = z.infer<typeof moduleSchema>;
