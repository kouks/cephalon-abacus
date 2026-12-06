import { z } from 'zod';

import { forcedProcSchema } from './attack';
import { itemShape, list, nonNegative, object, positive, positiveInt } from './primitives';
import { weaponClassSchema } from './weaponClass';

/** What a hit multiplies a physical type by, besides its multiplier: the wiki's SlashMultiplier. */
const physicalSchema = object({
  impact: positive.exactOptional(),
  puncture: positive.exactOptional(),
  slash: positive.exactOptional(),
});

/** One part of a swing, as the wiki's Module:Stances/data has it (BIBLE §12). */
const hitSchema = object({
  /** Of the weapon's damage: 3 for 300%. */
  multiplier: nonNegative,
  /** How many times it lands: the wiki's Hits. */
  count: positiveInt,
  physical: physicalSchema.exactOptional(),
  /** The wiki's StatusMultiplier, which it doesn't explain: 2 on a few hits. */
  statusMultiplier: positive.exactOptional(),
  forcedProcs: list(forcedProcSchema).exactOptional(),
  /** How it hits where it isn't a sweep: a slam, a spin (the wiki's "360"), a wave or a thrust. */
  kind: z.enum(['slam', 'spin', 'ranged', 'thrust']).exactOptional(),
});

/** A swing: the wiki's attack, one animation, and the hits it lands. */
const swingSchema = object({ hits: z.array(hitSchema).min(1).readonly() });

/** How the player does a combo: standing, moving forward, blocking, or both. */
export const comboInputSchema = z.enum(['neutral', 'forward', 'block', 'forward-block']);

const comboSchema = object({
  input: comboInputSchema,
  /** Absent where the wiki gives it none. */
  name: z.string().min(1).exactOptional(),
  /** Seconds the whole combo takes at attack speed 1: the wiki's Duration. Absent: it has none. */
  duration: positive.exactOptional(),
  swings: z.array(swingSchema).min(1).readonly(),
});

/** Each input names one combo. */
const checkInputs = (combos: readonly { readonly input: string }[], context: z.RefinementCtx) => {
  combos.forEach(({ input }, index) => {
    if (combos.findIndex((each) => each.input === input) === index) return;
    context.addIssue({
      code: 'custom',
      path: ['combos', index, 'input'],
      message: `Another combo has the input "${input}"`,
    });
  });
};

/**
 * A stance: its class's combos, each a sequence of swings (BIBLE §12). A class's combos without a
 * stance are a stance too, `stanceless`, as the wiki's StancelessStance.
 */
export const stanceSchema = object({
  ...itemShape,
  class: weaponClassSchema,
  stanceless: z.literal(true).exactOptional(),
  combos: z.array(comboSchema).min(1).readonly(),
}).superRefine(({ combos }, context) => {
  checkInputs(combos, context);
});

export type Stance = z.infer<typeof stanceSchema>;
export type StanceHit = z.infer<typeof hitSchema>;
export type ComboInput = z.infer<typeof comboInputSchema>;
