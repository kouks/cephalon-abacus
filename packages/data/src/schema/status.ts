import { z } from 'zod';

import { damageTypeSchema } from './damageType';
import { layerSchema } from './damageTypeRule';
import { bucketNameSchema, opSchema, scopeSchema } from './effect';
import {
  itemShape,
  list,
  nonNegative,
  object,
  positive,
  positiveInt,
  slugSchema,
} from './primitives';

/** How a new stack of a status joins the ones an enemy has (BIBLE §8). */
const stackingSchema = z.discriminatedUnion('kind', [
  /** Each stack lasts its own time, and there is no limit: Bleed, Poison, Tesla Chain. */
  object({ kind: z.literal('independent') }),
  /** Each stack lasts its own time; past the most, the oldest goes, however long it has left. */
  object({ kind: z.literal('capped'), most: positiveInt }),
  /** One instance: a new stack joins it and makes every stack last the longest duration (Heat). */
  object({ kind: z.literal('merged') }),
]);

/**
 * An effect that comes on in steps rather than at once, as Heat's armor strip does (the wiki's Heat
 * page): at step k of `steps`, a share of what is left (MULTIPLY) leaves (1 + first)^(k ÷ steps) of it.
 * A step comes every `every` seconds, times status duration, while the status is on the enemy, and
 * one goes every `back` seconds once it is gone.
 */
const rampSchema = object({ steps: positiveInt, every: positive, back: positive });

/**
 * What a status does to the hits it meets, by its stacks: an effect on a bucket worth `first` at one
 * stack and `more` for each after it (BIBLE §8). `atMost` is what it is worth once the status reaches
 * its most: Cold's +1.0 crit damage while the enemy is frozen.
 */
const statusEffectSchema = object({
  bucket: bucketNameSchema,
  op: opSchema,
  first: z.number(),
  more: z.number(),
  atMost: z.number().exactOptional(),
  /** The hits it reaches. Absent: all of them. Cold's and Puncture's miss AoE. */
  scope: list(scopeSchema).exactOptional(),
  /** How it comes on over time. Absent: at once, with the stacks. */
  ramp: rampSchema.exactOptional(),
}).refine(
  ({ ramp, op }) => ramp === undefined || op === 'MULTIPLY',
  'Expected a ramp only on a share of what is left (MULTIPLY)',
);

/**
 * A status whose stacks go off rather than tick, as Blast's do (the wiki's Blast page): each goes off
 * once, as its stack ends, for the coefficient × its seed, with no +1. At `goesOffAt` stacks they all
 * go off at once. Each also deals `burst` × its seed to the other enemies within `reach` metres when
 * they go off early or the enemy dies, which the enemy itself doesn't take.
 */
const fuseSchema = object({ goesOffAt: positiveInt, burst: positive, reach: positive });

/**
 * How a damage-over-time status ticks (BIBLE §8, the wiki's Damage over Time page): a tick is
 * (seed + 1) × coefficient × the bonuses, a second apart, for as long as the stack lasts.
 */
const dotSchema = object({
  /** The share of its seed a tick deals: 0.35 for Slash, 0.5 for the others. */
  coefficient: positive,
  /** Seconds before the first tick: 1 for Slash, Toxin and Heat, none for Electricity and Gas. */
  delay: nonNegative,
  /** The damage type of its ticks: Cinematic for Slash, which armor doesn't reduce. */
  dealsAs: damageTypeSchema,
  /** The element whose bonuses raise its ticks. Absent: none, as Slash. */
  scaledBy: damageTypeSchema.exactOptional(),
  /** Metres it reaches around the target: Electricity's chain, Gas's cloud. */
  reach: positive.exactOptional(),
  /** How its reach grows with each stack after the first, and its most: Gas's cloud's. */
  grows: object({ perStack: positive, upTo: positive }).exactOptional(),
  /**
   * Its pulse outlives its enemy: it goes on ticking on those around for as long as its stacks had
   * left on average (Gas's cloud, Update 27.3). Absent: it ends with its enemy.
   */
  lingers: z.literal(true).exactOptional(),
  /**
   * Its stacks on an enemy tick together, a second apart on one pulse, as one number with one +1:
   * Gas and Electricity (T-51). Absent: each stack ticks on its own.
   */
  ticksTogether: z.literal(true).exactOptional(),
  /** Its stacks go off once, as they end, rather than tick: Blast. Absent: they tick. */
  fuse: fuseSchema.exactOptional(),
}).refine(
  ({ fuse, ticksTogether }) => fuse === undefined || ticksTogether === undefined,
  'Expected a fuse only on a status whose stacks go off on their own',
);

/**
 * What a status gives the enemy when a layer it amplifies breaks (BIBLE §8, the wiki's Magnetic page):
 * a proc of a status that ticks on the enemy's pulse, whose seed is a share of the layer's most for
 * each stack of this one.
 */
const onBreakSchema = object({
  layers: z.array(layerSchema).min(1).readonly(),
  proc: slugSchema,
  /**
   * The proc's tick before its bonuses, as a share of the layer's most for each stack the enemy has
   * after the breaking shot, rounded to a whole number: Magnetic's 1/240 (T-49). The break's hit, and
   * the proc's seed, is that over the proc's coefficient, with faction and status damage; the weapon's
   * damage and elements don't count.
   */
  tickPerStack: positive,
});

/**
 * A status effect, by the `proc` slug that damage types name in damageTypes.json, or that only some
 * attacks inflict: Microwave.
 */
export const statusSchema = object({
  ...itemShape,
  /** How long a stack lasts, in seconds, before status duration bonuses. Absent: until it dies. */
  duration: positive.exactOptional(),
  /**
   * Seconds a stack lasts more for each combo tier of the hit that inflicted it, as Lifted's 1 (the
   * wiki's Lifted page). A status with it isn't extended by status duration (the wiki's Melee page).
   */
  perComboTier: positive.exactOptional(),
  stacking: stackingSchema,
  /** The most stacks an enemy takes while it has Overguard left: Cold's 4. */
  overguardMost: positiveInt.exactOptional(),
  effects: list(statusEffectSchema).exactOptional(),
  dot: dotSchema.exactOptional(),
  onBreak: onBreakSchema.exactOptional(),
  confidence: z.enum(['W', 'W?', 'C', 'T']),
}).refine(({ dot, duration }) => dot === undefined || duration !== undefined, {
  path: ['duration'],
  error: 'A status that ticks lasts a while',
});

export type Status = z.infer<typeof statusSchema>;
export type Stacking = z.infer<typeof stackingSchema>;
export type StatusEffect = z.infer<typeof statusEffectSchema>;
export type Ramp = z.infer<typeof rampSchema>;
export type Dot = z.infer<typeof dotSchema>;
export type OnBreak = z.infer<typeof onBreakSchema>;

/** A status a hit inflicts, by its id in statuses.json: a share of one in expected value. */
export const procSchema = object({ status: slugSchema, count: positive });

export type Proc = z.infer<typeof procSchema>;
