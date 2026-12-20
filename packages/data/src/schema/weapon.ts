import { z } from 'zod';

import { attackSchema } from './attack';
import { convertSchema } from './convert';
import { checkAttacks } from './weaponAttacks';
import { effectSchema } from './effect';
import { moduleSchema, polaritySchema } from './module';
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
import { progenitorSchema } from './progenitor';
import { checkSharedStacks } from './sharedStacks';
import { comboInputSchema } from './stance';
import { compatTagSchema, slotSchema, stanceClassSchema, weaponClassSchema } from './weaponClass';

const reloadShape = {
  magazine: positive,
  /** Absent: unlimited. */
  maxAmmo: positive.exactOptional(),
  /** The reload replaces the last shot's delay (Vectis). */
  reloadHidesDelay: z.boolean().exactOptional(),
  /** Its own share of the magazine reloaded a second while holstered (the wiki's Reload page). */
  holsterReload: positive.exactOptional(),
};

const ammoSchema = z.discriminatedUnion('reloadStyle', [
  object({ ...reloadShape, reloadStyle: z.literal('magazine'), reloadTime: nonNegative }),
  object({ ...reloadShape, reloadStyle: z.literal('perShell'), reloadTime: nonNegative }),
  object({
    ...reloadShape,
    reloadStyle: z.literal('battery'),
    regenRate: positive,
    regenDelay: nonNegative,
  }),
]);

/** The shot combo. Every sniper rifle uses one formula; these are its inputs (BIBLE §4). */
const sniperComboSchema = object({
  /** Hits before the first multiplier. */
  minHits: positiveInt,
  /** Seconds without a hit before the combo drops by one. */
  reset: positive,
});

/**
 * A melee weapon's own numbers (BIBLE §12). Its heavy and slide attacks are attacks of their own, the
 * heavy attack with its wind-up as its charge.
 */
const meleeSchema = object({
  range: positive,
  /** Seconds a hit keeps the combo going, or `'endless'`: Xoris's never runs out (BIBLE §12). */
  comboDuration: z.union([positive, z.literal('endless')]),
  followThrough: nonNegative,
  stanceClass: stanceClassSchema,
  /** The combo multiplier it stops at, where not 12x: Venka Prime's 13x (BIBLE §12). */
  comboMost: positiveInt.exactOptional(),
  /** The attack a stance's slam hits are: its slam attack (BIBLE §12, T-16). Absent: the firing mode. */
  slam: slugSchema.exactOptional(),
  /** The attack a stance's ranged hits are: Exalted Blade's energy wave (BIBLE §12). */
  ranged: slugSchema.exactOptional(),
  /** Its second heavy attack, which a fight alternates with the first (ABA-396). Absent: one. */
  secondHeavy: slugSchema.exactOptional(),
  /**
   * A stance's combos whose every swing sets off what the normal attack does, at the swing's
   * multiplier: Hate's spectral blade (ABA-482). Absent: none does, a stance naming its own waves.
   */
  swingsSetOff: list(comboInputSchema).exactOptional(),
});

const gauge = { perHit: positive, max: positive };
/**
 * What turns a form on: a gun's gauge full, in rounds (Laetum: 18 a weak point hit, 216 at most); a
 * melee weapon's heavy attack at this combo multiplier or more, for this many seconds, unrenewed.
 */
const chargeSchema = z.discriminatedUnion('source', [
  object({ source: z.literal('weakPointHit'), ...gauge }),
  object({ source: z.literal('directHit'), ...gauge }),
  object({ source: z.literal('heavyAtCombo'), combo: positive, duration: positive }),
]);

/**
 * An Incarnon form (BIBLE §14): its attacks, which join the weapon's with the `incarnon` flag, the
 * first a gun's form's firing mode; what turns it on; and its evolutions from tier 2 on, tier 1
 * being the form, each choice a module a build can take. Its bonuses are the weapon's passives on
 * `incarnonFormActive`. A melee form may have no attacks: a Genesis's swings the weapon's own.
 */
const incarnonSchema = object({
  attacks: z.array(attackSchema).readonly(),
  charge: chargeSchema,
  evolutions: list(object({ tier: positiveInt, choices: z.array(moduleSchema).min(1).readonly() })),
  /** What the form turns the weapon's damage into: Ruvox's Impact into Puncture (ABA-485). */
  converts: convertSchema.exactOptional(),
}).refine(({ attacks, charge }) => attacks.length > 0 || charge.source === 'heavyAtCombo', {
  error: "A gun's form fires an attack of its own",
  path: ['attacks'],
});

/** A weapon is data only: weapon-level fields plus its attacks (BIBLE §4). */
export const weaponSchema = object({
  ...itemShape,
  slot: slotSchema,
  class: list(weaponClassSchema),
  compatTags: list(compatTagSchema).exactOptional(),
  /** The weapon and its variants, which share a riven: the wiki's `Family`, the Kohm's and Kuva Kohm's `kohm`. */
  family: slugSchema.exactOptional(),
  maxRank: z.union([z.literal(30), z.literal(40)], { error: 'Expected 30 or 40' }),
  /** What fire rate bonuses are multiplied by: 2 on bows and what counts as one (BIBLE §9). */
  fireRateBonusScale: positive.exactOptional(),
  /** The polarities its slots come with, one for each slot that has one. */
  polarities: list(polaritySchema).exactOptional(),
  exilusPolarity: polaritySchema.exactOptional(),
  progenitor: progenitorSchema.exactOptional(),
  /**
   * A Kuva, Tenet or Coda weapon: it can carry a bonus element, which the build sets
   * (`build.progenitor`, BIBLE §14). Its own `progenitor`, where it has one, is the default.
   */
  valence: z.literal(true).exactOptional(),
  innatePassives: list(effectSchema).exactOptional(),
  perkHooks: list(hookRefSchema).exactOptional(),
  incarnon: incarnonSchema.exactOptional(),
  ammo: ammoSchema.exactOptional(),
  /** A scoped weapon's zoom levels and their bonuses. Aiming starts at the first, its default. */
  zoomLevels: list(object({ zoom: positive, effects: list(effectSchema) })).exactOptional(),
  sniperCombo: sniperComboSchema.exactOptional(),
  melee: meleeSchema.exactOptional(),
  /** Its damage scales with its warframe's ability strength: an exalted weapon (ABA-39 sets it). */
  scalesWithAbilityStrength: z.literal(true).exactOptional(),
  attacks: z.array(attackSchema).min(1).readonly(),
}).superRefine((weapon, context) => {
  checkAttacks(weapon, context);
  checkSharedStacks(weapon.innatePassives ?? [], context);
});

export type Weapon = z.infer<typeof weaponSchema>;
