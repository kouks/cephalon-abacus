import { z } from 'zod';

import type { Attack } from './attack';
import { attackSchema } from './attack';
import { effectSchema } from './effect';
import { moduleSchema } from './module';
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
import { compatTagSchema, slotSchema, weaponClassSchema } from './weaponClass';

const reloadShape = {
  magazine: positive,
  /** Absent: unlimited. */
  maxAmmo: positive.exactOptional(),
  /** The reload replaces the last shot's delay (Vectis). */
  reloadHidesDelay: z.boolean().exactOptional(),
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
  comboDuration: positive,
  followThrough: nonNegative,
  stanceClass: weaponClassSchema,
  /** The combo multiplier it stops at, where not 12x: Venka Prime's 13x (BIBLE §12). */
  comboMost: positiveInt.exactOptional(),
  /** The attack a stance's slam hits are: its slam attack (BIBLE §12, T-16). Absent: the firing mode. */
  slam: slugSchema.exactOptional(),
  /** The attack a stance's ranged hits are: Exalted Blade's energy wave (BIBLE §12). */
  ranged: slugSchema.exactOptional(),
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
 * `incarnonFormActive`.
 */
const incarnonSchema = object({
  attacks: z.array(attackSchema).min(1).readonly(),
  charge: chargeSchema,
  evolutions: list(object({ tier: positiveInt, choices: z.array(moduleSchema).min(1).readonly() })),
});

type AttackLists = {
  readonly attacks: readonly Attack[];
  readonly incarnon?: { readonly attacks: readonly Attack[] };
  readonly melee?: { readonly slam?: string; readonly ranged?: string };
};

/** Attack ids are unique in a weapon, and linked attacks, its slam and its ranged name one of them. */
const checkAttacks = ({ attacks, incarnon, melee }: AttackLists, context: z.RefinementCtx) => {
  const all = [
    ...attacks.map((attack, index) => ({ attack, path: ['attacks', index] })),
    ...(incarnon?.attacks ?? []).map((attack, index) => ({
      attack,
      path: ['incarnon', 'attacks', index],
    })),
  ];
  const ids = all.map(({ attack }) => attack.id);
  const report = (path: (string | number)[], message: string) => {
    context.addIssue({ code: 'custom', path, message });
  };
  all.forEach(({ attack, path }, position) => {
    if (ids.indexOf(attack.id) !== position) {
      report([...path, 'id'], `Another attack of this weapon has the id "${attack.id}"`);
    }
    for (const [index, target] of (attack.linkedAttacks ?? []).entries()) {
      if (target !== attack.id && ids.includes(target)) continue;
      report([...path, 'linkedAttacks', index], `No other attack here has the id "${target}"`);
    }
  });
  for (const key of ['slam', 'ranged'] as const) {
    const target = melee?.[key];
    if (target !== undefined && !ids.includes(target)) {
      report(['melee', key], `No attack here has the id "${target}"`);
    }
  }
};

/** A weapon is data only: weapon-level fields plus its attacks (BIBLE §4). */
export const weaponSchema = object({
  ...itemShape,
  slot: slotSchema,
  class: list(weaponClassSchema),
  compatTags: list(compatTagSchema).exactOptional(),
  maxRank: z.union([z.literal(30), z.literal(40)], { error: 'Expected 30 or 40' }),
  /** What fire rate bonuses are multiplied by: 2 on bows and what counts as one (BIBLE §9). */
  fireRateBonusScale: positive.exactOptional(),
  progenitor: progenitorSchema.exactOptional(),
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
