import { z } from 'zod';

import { forcedProcSchema } from './attack';
import {
  itemIdSchema,
  itemShape,
  list,
  nonNegative,
  object,
  positive,
  positiveInt,
  slugSchema,
} from './primitives';
import { stanceClassSchema } from './weaponClass';

/** What a hit multiplies a physical type by, besides its multiplier: the wiki's SlashMultiplier. */
const physicalSchema = object({
  impact: positive.exactOptional(),
  puncture: positive.exactOptional(),
  slash: positive.exactOptional(),
});

/** How a hit hits where it isn't a sweep: a slam, a spin (the wiki's "360"), a wave or a thrust. */
export const stanceHitKindSchema = z.enum(['slam', 'spin', 'ranged', 'thrust']);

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
  kind: stanceHitKindSchema.exactOptional(),
  /** The weapon's attack it is, in a weapon's own combo: Verdilac's wave (ABA-448). Absent: by kind. */
  attack: slugSchema.exactOptional(),
});

/** A swing: the wiki's attack, one animation, and the hits it lands. */
const swingSchema = object({
  hits: z.array(hitSchema).min(1).readonly(),
  /** Seconds from its hit to the next swing's at attack speed 1, timed in the game (T-16). */
  seconds: positive.exactOptional(),
});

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

type Checked = {
  readonly input: string;
  readonly swings: readonly { readonly seconds?: number }[];
};

/** Each input names one combo, and a combo's swings are timed all or none. */
const checkCombos = (combos: readonly Checked[], context: z.RefinementCtx) => {
  combos.forEach(({ input, swings }, index) => {
    const report = (key: string, message: string) => {
      context.addIssue({ code: 'custom', path: ['combos', index, key], message });
    };
    if (combos.findIndex((each) => each.input === input) !== index) {
      report('input', `Another combo has the input "${input}"`);
    }
    const timed = swings.filter(({ seconds }) => seconds !== undefined).length;
    if (timed > 0 && timed < swings.length) report('swings', 'Time every swing, or none');
  });
};

/**
 * A stance: its class's combos, each a sequence of swings (BIBLE §12). A class's combos without a
 * stance are a stance too, `stanceless`, as the wiki's StancelessStance.
 */
export const stanceSchema = object({
  ...itemShape,
  class: stanceClassSchema,
  stanceless: z.literal(true).exactOptional(),
  /** The weapon whose own combos these are, each in place of its stance's for its input (ABA-448). */
  weapon: itemIdSchema.exactOptional(),
  combos: z.array(comboSchema).min(1).readonly(),
}).superRefine(({ combos }, context) => {
  checkCombos(combos, context);
});

export type Stance = z.infer<typeof stanceSchema>;
export type StanceHit = z.infer<typeof hitSchema>;
export type ComboInput = z.infer<typeof comboInputSchema>;
