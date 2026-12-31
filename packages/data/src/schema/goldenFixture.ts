import { z } from 'zod';

import { damageTypeSchema } from './damageType';
import { layerSchema } from './damageTypeRule';
import { enemySchema } from './enemy';
import {
  breakSchema,
  colourSchema,
  extraSchema,
  pulseLayeredSchema,
  pulseSchema,
  tickSchema,
} from './goldenObserved';
import { moduleSchema } from './module';
import {
  gameVersionSchema,
  list,
  nonNegative,
  object,
  positive,
  positiveInt,
  slugSchema,
} from './primitives';
import { scenarioSchema } from './scenario';
import { weaponSchema } from './weapon';

/** The hits that a layer took until it was gone. */
const depletedSchema = object({
  layer: layerSchema,
  hits: z.partialRecord(colourSchema, positiveInt).readonly(),
  /** The one that finished it, which is among the hits. */
  last: colourSchema,
}).refine(({ hits, last }) => hits[last] !== undefined, 'Expected the last hit among the hits');

/** The numbers one hit showed on each layer: on a fresh enemy, or after other hits of the same attack. */
const layeredSchema = object({
  before: z.partialRecord(colourSchema, positiveInt).readonly().exactOptional(),
  colour: colourSchema,
  shown: z
    .partialRecord(layerSchema, nonNegative)
    .readonly()
    .refine((shown) => Object.keys(shown).length > 0, 'Expected a number on some layer'),
});

/** What was seen in the game, exactly as it was reported. */
const observedSchema = object({
  /** The arsenal's damage per type, which is not quantized. */
  arsenalDamage: z.partialRecord(damageTypeSchema, nonNegative).readonly().exactOptional(),
  /** The arsenal's total damage, which counts multishot. */
  arsenalTotal: nonNegative.exactOptional(),
  /** Other numbers of the arsenal, by the name of the stat: fireRate, magazine… */
  arsenal: z.record(z.string().min(1), nonNegative).readonly().exactOptional(),
  /** The numbers that hits showed. */
  hits: z.partialRecord(colourSchema, nonNegative).readonly().exactOptional(),
  /** The attack they are of, of those the shot sets off: an explosion. Absent: the shot's own. */
  hitsOf: slugSchema.exactOptional(),
  /** The swing of the scenario's stance combo, from 1, whose first hit or hit of `hitsOf` they are. */
  swing: positiveInt.exactOptional(),
  /** Which of the swing's hits they are, from 1, in the stance's order (T-104). Absent: the first. */
  swingHit: positiveInt.exactOptional(),
  /** The hits read are those that Attrition multiplied (BIBLE §14). Absent: those it didn't. */
  boosted: z.literal(true).exactOptional(),
  /** The hits read are of the explosions aimed at a head that took headshot bonuses (T-102). Absent: the others. */
  nearHead: z.literal(true).exactOptional(),
  /** The seconds that some shots took (a timed stance combo's swings from its first), or a magazine. */
  firing: list(
    object({ shots: z.union([positive, z.literal('magazine')]), seconds: positive }),
  ).exactOptional(),
  /** How many projectiles each shot fired, counted from its numbers: the multishot rounded either way. */
  projectiles: list(positiveInt).exactOptional(),
  /** What wore an enemy down, layer by layer. The hits go through the layers as the engine has them. */
  depleted: z.array(depletedSchema).min(1).readonly().exactOptional(),
  layered: z.array(layeredSchema).min(1).readonly().exactOptional(),
  /** Types that never proc'd. */
  neverProcs: list(damageTypeSchema).exactOptional(),
  /** The ticks of procs the hits inflicted, by the status. */
  ticks: list(tickSchema).exactOptional(),
  /** The pulses of the DoT stacks the case puts on the enemy (`enemy.dots`). */
  pulses: list(pulseSchema).exactOptional(),
  pulsesLayered: z.array(pulseLayeredSchema).min(1).readonly().exactOptional(),
  /** What the layers the case says just broke gave (`enemy.broken`). */
  breaks: list(breakSchema).exactOptional(),
  /** What the extra hits of the hits showed, by the hits' colours. */
  extras: list(extraSchema).exactOptional(),
  /** What the DoTs of all a hit's extra hits ticked, as the one number the game showed (T-119). */
  extrasTick: pulseSchema.exactOptional(),
  /** All the ticks of a hit's procs and of its extra hits', as the one number Harmony shows (T-140). */
  atOnce: pulseSchema.exactOptional(),
})
  .refine((observed) => Object.keys(observed).length > 0, 'Expected something observed')
  .refine(({ hits, hitsOf }) => hitsOf === undefined || hits !== undefined, 'hitsOf needs hits');

/** How far the exact value may be from the reported one: half a unit of its last digit, or more. */
const toleranceSchema = object({
  arsenal: nonNegative.exactOptional(),
  hits: nonNegative.exactOptional(),
  seconds: nonNegative.exactOptional(),
  /** Of `atOnce` alone, as a share of the number, which many ticks add up to. */
  atOnce: nonNegative.exactOptional(),
});

const reportSchema = object({
  on: z.iso.date(),
  /** Word for word, with typos fixed. */
  words: z.string().min(1),
});

/** An in-game test that the engine has to agree with (BIBLE §16). */
export const goldenFixtureSchema = object({
  id: z.string().regex(/^T-[1-9]\d*$/, 'Expected a test, e.g. "T-4"'),
  question: z.string().min(1),
  bible: z.string().regex(/^§\d+$/, 'Expected a section, e.g. "§7"'),
  gameVersion: gameVersionSchema,
  reports: z.array(reportSchema).min(1).readonly(),
  /** What the reader should know: what was predicted, and what had to be inferred. */
  notes: z.string().min(1).exactOptional(),
  /** What the library doesn't have, e.g. a Riven. */
  modules: list(moduleSchema).exactOptional(),
  weapons: list(weaponSchema).exactOptional(),
  enemies: list(enemySchema).exactOptional(),
  tolerance: toleranceSchema,
  cases: z
    .array(
      object({
        name: z.string().min(1),
        scenario: scenarioSchema,
        /** How many pellets the beam's merged hit summed, where it can sum more than one count. */
        merged: positiveInt.exactOptional(),
        /** Where this case needs more than the fixture's: a hit that multiplies a rounded input. */
        tolerance: toleranceSchema.exactOptional(),
        observed: observedSchema,
      }),
    )
    .min(1)
    .readonly(),
});

export type Depleted = z.infer<typeof depletedSchema>;
export type Layered = z.infer<typeof layeredSchema>;
export type Observed = z.infer<typeof observedSchema>;
export type Tolerance = z.infer<typeof toleranceSchema>;
export type GoldenFixture = z.infer<typeof goldenFixtureSchema>;
