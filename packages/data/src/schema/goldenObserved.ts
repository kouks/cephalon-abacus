import { z } from 'zod';

import { breakableSchema, layerSchema } from './damageTypeRule';
import { nonNegative, object, positiveInt, slugSchema } from './primitives';

/**
 * The colours of damage numbers, by crit tier: past red the game marks tiers 4 to 6 with one to three
 * exclamation marks, and shows every tier above 6 as red!!! too (Pavel, BIBLE §7), so a fixture
 * records red!!! only where its crit chance can't reach tier 7.
 */
export const COLOURS = ['white', 'yellow', 'orange', 'red', 'red!', 'red!!', 'red!!!'] as const;

export const colourSchema = z.enum(COLOURS);

/** A DoT tick's number, the colour of the hit whose proc it is, and how many it dealt (BIBLE §8). */
export const tickSchema = object({
  status: slugSchema,
  of: colourSchema,
  shown: nonNegative,
  count: positiveInt.exactOptional(),
});

/**
 * The number a pulse of the DoT stacks on the enemy showed, of a status whose stacks tick together
 * (BIBLE §8, T-51), on the layer it met.
 */
export const pulseSchema = object({ status: slugSchema, shown: nonNegative });

/** What a pulse showed on each layer, after other hits and pulses of the same case. */
export const pulseLayeredSchema = object({
  before: object({
    hits: z.partialRecord(colourSchema, positiveInt).readonly().exactOptional(),
    pulses: positiveInt.exactOptional(),
  }).exactOptional(),
  status: slugSchema,
  shown: z
    .partialRecord(layerSchema, nonNegative)
    .readonly()
    .refine((shown) => Object.keys(shown).length > 0, 'Expected a number on some layer'),
});

/**
 * What a layer's break gave with a status on the enemy that gives a proc for it (BIBLE §8, T-49): the
 * hit's number, its proc's first tick on each layer, a tick after that, and how many ticks there were.
 */
export const breakSchema = object({
  layer: breakableSchema,
  hit: nonNegative.exactOptional(),
  first: z.partialRecord(layerSchema, nonNegative).readonly().exactOptional(),
  tick: nonNegative.exactOptional(),
  ticks: positiveInt.exactOptional(),
});

/**
 * What the extra hit of a hit of a colour showed on each layer (BIBLE §13, T-61), and a tick of the
 * DoT it procs (T-62).
 */
export const extraSchema = object({
  colour: colourSchema,
  /** Which of the hit's extra hits, from 1: Melee Afflictions' second (T-139). Absent: the first. */
  nth: positiveInt.exactOptional(),
  tick: nonNegative.exactOptional(),
  shown: z
    .partialRecord(layerSchema, nonNegative)
    .readonly()
    .refine((shown) => Object.keys(shown).length > 0, 'Expected a number on some layer'),
});

export type Colour = z.infer<typeof colourSchema>;
export type Tick = z.infer<typeof tickSchema>;
export type Pulse = z.infer<typeof pulseSchema>;
export type PulseLayered = z.infer<typeof pulseLayeredSchema>;
export type BreakSeen = z.infer<typeof breakSchema>;
export type ExtraSeen = z.infer<typeof extraSchema>;
