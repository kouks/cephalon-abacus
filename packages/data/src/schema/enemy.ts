import { z } from 'zod';

import { damageTypeSchema } from './damageType';
import { bodyPartSchema } from './effect';
import {
  hookRefSchema,
  itemShape,
  list,
  nonNegative,
  object,
  positive,
  positiveInt,
  slugSchema,
} from './primitives';
import type { ScaledStat } from './scaling';

/** A place to hit (BIBLE §11). */
const enemyPartSchema = object({
  id: slugSchema,
  /** What it multiplies damage by. 0: it takes none. */
  multiplier: nonNegative,
  /** Absent: an ordinary part of the body. */
  countsAs: z.array(bodyPartSchema).min(1).readonly().exactOptional(),
  /** What it multiplies the crit multiplier by: 2 on most heads that have one. */
  headcrit: positive.exactOptional(),
  /** It raises every hit by a crit tier, white ones too (BIBLE §7). */
  promotes: z.literal(true).exactOptional(),
  /**
   * Its own health, which the number health shows for each hit on it wears down (BIBLE §11): the hit
   * that breaks it shows 2 × the hit − what it had left (T-43). `grows`: as the enemy's health does.
   * `count`: how many it has, each with that health, which hits break one after another (a Rogue
   * Culverin's two canisters). `selfDestruct`: the seconds after the last breaks that the enemy dies.
   */
  health: object({
    amount: positive,
    grows: z.boolean(),
    count: z.int().min(2).exactOptional(),
    selfDestruct: positive.exactOptional(),
  }).exactOptional(),
});

/**
 * A boss's cap on what one trigger pull deals (BIBLE §10): damage, or a share of its max health,
 * health alone (Update 40). The wiki's Hemocyte page gives its curve.
 */
const attenuationSchema = object({
  perTrigger: z.union([positive, object({ ofHealth: positive })]),
  /** What a trigger of a weapon with more than one pellet counts as: 0.8 on the Zealoid Prelate. */
  shotgun: positive.exactOptional(),
});

const share = nonNegative.max(1);

/**
 * A Sentient's damage adaptation (the wiki's Sentient page, BIBLE §10): at each gate of health lost
 * it resists the type it took most since the last, by the next of its resistances and its lasting
 * share too, and while its health is above a band's share no hit deals more than its most of it.
 */
const adaptationSchema = object({
  gates: z.array(share).min(1).readonly(),
  resistances: z.array(share).min(1).readonly(),
  /** What each adapted type keeps when the others are reset: 40%. */
  lasting: share,
  hitCap: list(object({ above: share, most: share })),
  /** Types that don't count towards it: True, Finisher and Cinematic, Bleed's ticks included. */
  ignores: list(damageTypeSchema),
}).refine(
  ({ gates, resistances }) => gates.length === resistances.length,
  'Expected a resistance for each gate',
);

const partsSchema = list(enemyPartSchema)
  .refine((parts) => parts.some(({ id }) => id === 'body'), 'Expected a part "body"')
  .refine(
    (parts) => new Set(parts.map(({ id }) => id)).size === parts.length,
    'Expected each part once',
  );

/** An enemy preset: its stats at its base level, and what hits on it meet (BIBLE §10). */
/** What sets an enemy apart: a boss, an Eximus, a cap on a trigger pull's damage. */
export const enemyFlagSchema = z.enum(['boss', 'eximus', 'hasAttenuation']);

/**
 * What a fight against a group makes of an enemy (BIBLE §18): an Eximus, a heavy or special unit (a
 * boss among them), or the rest.
 */
export const ROLES = ['eximus', 'heavy', 'fodder'] as const;

export const enemySchema = object({
  ...itemShape,
  faction: slugSchema,
  /** Whose curves its stats grow along: usually its faction's. */
  scalingProfile: slugSchema,
  baseLevel: positiveInt,
  baseHealth: positive,
  baseShield: nonNegative,
  baseArmor: nonNegative,
  baseOverguard: nonNegative,
  bodyParts: partsSchema,
  /** The most stacks of a status it takes: 4 of Cold on bosses. Absent: the status' own cap. */
  statusCaps: z.partialRecord(damageTypeSchema, positiveInt).readonly().exactOptional(),
  flags: list(enemyFlagSchema).exactOptional(),
  /** Absent: an Eximus where it is flagged one, and otherwise the rest (`roleOf`). */
  role: z.enum(ROLES).exactOptional(),
  attenuation: attenuationSchema.exactOptional(),
  adaptation: adaptationSchema.exactOptional(),
  /** What it takes less of, besides armor: the Summulyst's innate 30% is 0.3 (BIBLE §10, T-93). */
  damageReduction: z.number().positive().lt(1).exactOptional(),
  /** Damage reductions of its own, by hook. */
  drHooks: list(hookRefSchema).exactOptional(),
});

export type Adaptation = z.infer<typeof adaptationSchema>;
export type Attenuation = z.infer<typeof attenuationSchema>;
export type EnemyPart = z.infer<typeof enemyPartSchema>;
export type Enemy = z.infer<typeof enemySchema>;
export type Role = (typeof ROLES)[number];

/** Its role: its own, or an Eximus where it is flagged one, and otherwise the rest. */
export const roleOf = ({ role, flags = [] }: Pick<Enemy, 'role' | 'flags'>): Role =>
  role ?? (flags.includes('eximus') ? 'eximus' : 'fodder');

/** An enemy's stats at its base level. */
export const baseOf = (enemy: Enemy): Readonly<Record<ScaledStat, number>> => ({
  health: enemy.baseHealth,
  shield: enemy.baseShield,
  armor: enemy.baseArmor,
  overguard: enemy.baseOverguard,
});
