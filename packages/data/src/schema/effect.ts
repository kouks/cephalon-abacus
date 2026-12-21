import { z } from 'zod';

import { conditionSchema } from './condition';
import { damageTypeSchema } from './damageType';
import { list, nonNegative, object, positive, slugSchema } from './primitives';
import { shardColourSchema } from './shard';
import { slotSchema, weaponClassSchema } from './weaponClass';

export const opSchema = z.enum(['STACKING_MULTIPLY', 'MULTIPLY', 'ADD', 'OVERRIDE']);

/** What a bonus reaches: the direct hit, proc DoTs, extra hits, AoE (BIBLE §5). */
export const scopeSchema = z.enum(['direct', 'proc', 'extraHit', 'aoe']);

/** The shape of a bucket name. That the bucket exists is checked against buckets.json (ABA-7). */
export const bucketNameSchema = z
  .string()
  .regex(/^[a-z][A-Za-z0-9-]*(?:\.[a-z][A-Za-z0-9-]*)*$/, 'Expected a bucket, e.g. "damage.base"');

/**
 * What a value can scale with. `abilityRange` is the build's (Seek, ABA-606), as `abilityDuration`
 * is (Redline, T-121); `comboTier` the combo multiplier minus 1; `stacksOf:<type>` the stacks of the status that type procs on the enemy the
 * hit meets (Secondary Shiver's Cold); `health` to `maxEnergy` the build's `player`.
 */
const variableSchema = z.union([
  z.enum([
    'stack',
    'statusType',
    'comboTier',
    ...(['abilityStrength', 'abilityRange', 'abilityDuration'] as const),
    'health',
    'armor',
    'shields',
    'overshields',
    'energy',
    'maxEnergy',
    /**
     * The attack's own explosion radius, before mods, or else its linked attacks' widest: Primary
     * Compression, which radius mods don't change (T-116).
     */
    'baseAoeRadius',
    /** The modded magazine: Primary Plated Round. */
    'magazine',
  ]),
  z.templateLiteral(['stacksOf:', damageTypeSchema]),
  /** The type's share of the modded damage, times the modded status chance: Melee Doughty. */
  z.templateLiteral(['statusChanceOf:', damageTypeSchema]),
  z.templateLiteral(['shardsOf:', shardColourSchema]),
]);

/**
 * A value that scales: `value` × each variable, those but `stack` first to the `power`, less `over`
 * and never below none, in whole steps of `per` (the stacks' where alone: ABA-636), and the whole at
 * most `max` (BIBLE §13). Melee Careen's x2.5 from 10 Cold is 1.5 × the stacks over 9, at most 1.5.
 */
const exprSchema = object({
  value: z.number(),
  times: z.array(variableSchema).min(1).readonly(),
  /** Plated Round's 15% × √(5 × magazine) is 0.335 × magazine to the 0.5. */
  power: positive.exactOptional(),
  over: nonNegative.exactOptional(),
  per: positive.exactOptional(),
  max: z.number().exactOptional(),
});

const valueSchema = z.union([z.number(), exprSchema], {
  error: 'Expected a number, or { value, times: ["stack" | "statusType" | …] }',
});

/**
 * A hit location that bonuses ask for. A part can be both (BIBLE §11). `body` is anywhere but a
 * head, as a body shot is to Meticulous Aim's page ("anything but a headshot").
 */
export const bodyPartSchema = z.enum(['head', 'weakPoint', 'body']);

export const TAGS = {
  attackTags: list(z.string().min(1)).exactOptional(),
  /** Tags it leaves out, of those `attackTags` lets in: Arcane Acceleration's shotguns. */
  exceptTags: list(z.string().min(1)).exactOptional(),
};

const filterSchema = object({
  ...TAGS,
  damageTypes: list(damageTypeSchema).exactOptional(),
  bodyPart: bodyPartSchema.exactOptional(),
});

/** One stat contribution from any source (BIBLE §15). */
export const effectSchema = object({
  bucket: bucketNameSchema,
  op: opSchema,
  value: valueSchema,
  scope: z.array(scopeSchema).min(1).readonly().exactOptional(),
  condition: conditionSchema.exactOptional(),
  filter: filterSchema.exactOptional(),
  /** The least rank its module needs for it: Deadhead's headshot bonus is its max rank's alone. */
  fromRank: z.int().min(1).exactOptional(),
  /**
   * Its own share of the max-rank value at each rank, from rank 0 to max, in place of its module's:
   * Primary Compression's x0.2 radius at every rank, beside damage that grows (ABA-336).
   */
  perRank: list(nonNegative).exactOptional(),
});

/** A separate hit that a hit creates, e.g. Xata's Whisper (BIBLE §13). */
export const spawnInstanceSchema = object({
  id: slugSchema,
  /** Share of the hit that created it. */
  pct: z.number().positive(),
  /**
   * "weapon" is a copy of the hit (Melee Duplicate); "chosen" is the element the build picks
   * (Resupply); "proc" is each status's own type, one for each the hit inflicts (Cascadia Empowered).
   */
  damageType: z.union([damageTypeSchema, z.enum(['weapon', 'chosen', 'proc'])]),
  /**
   * Its damage before its share, in place of the hit's: Cascadia Empowered's 750, which none of the
   * weapon's bonuses change but faction, which it counts once.
   */
  flat: positive.exactOptional(),
  /** The weapon classes or slots its share doubles on: Resupply's sniper rifles, Toxic Lash's melee. */
  doubledFor: list(z.union([weaponClassSchema, slotSchema])).exactOptional(),
  /**
   * Only a yellow crit makes it, as likely as this, which the module's rank scales instead of its
   * share: Melee Duplicate's 25% to 100% (an orange crit makes none, the wiki and T-67).
   */
  onCrit: z.number().positive().max(1).exactOptional(),
  /** Each hit makes it as likely as this, which the rank scales: Thunderbolt's 30% (its page). */
  chance: z.number().positive().max(1).exactOptional(),
  /** The attacks whose hits make it, by tag: Thunderbolt's arrows, not a Kuva Bramma's bombs. */
  filter: object(TAGS).exactOptional(),
  /** A reload clears it (Resupply). */
  clearedByReload: z.literal(true).exactOptional(),
  /** Battery weapons don't get it (Resupply). */
  notOnBatteries: z.literal(true).exactOptional(),
  /** Its share scales with its caster's ability strength (BIBLE §13). */
  scalesWithAbilityStrength: z.literal(true).exactOptional(),
  /** Blast detonations set it off too (Xata's Whisper, the wiki's Blast page). */
  offDetonations: z.literal(true).exactOptional(),
  procRule: z.enum(['never', 'statusChance', 'always']),
  critRule: z.enum(['never', 'independent']),
  /** Whether faction bonuses apply again on top of the hit's own. */
  factionRule: z.enum(['once', 'again']),
});

export type Variable = z.infer<typeof variableSchema>;
export type Op = z.infer<typeof opSchema>;
export type Scope = z.infer<typeof scopeSchema>;
export type BodyPart = z.infer<typeof bodyPartSchema>;
export type Expr = z.infer<typeof exprSchema>;
export type Effect = z.infer<typeof effectSchema>;
export type SpawnInstance = z.infer<typeof spawnInstanceSchema>;
