import { z } from 'zod';

import { conditionalsSchema } from './conditionals';
import { damageTypeSchema } from './damageType';
import {
  itemIdSchema,
  list,
  nonNegative,
  nonNegativeInt,
  object,
  positive,
  positiveInt,
  slugSchema,
} from './primitives';
import { playerSchema } from './player';
import { progenitorSchema } from './progenitor';
import { comboInputSchema } from './stance';

/** An equipped module. Without a rank it is at its max. */
export const moduleInstanceSchema = object({
  moduleId: itemIdSchema,
  rank: nonNegativeInt.exactOptional(),
  /** The element it adds, where the player picks one: Resupply's (BIBLE §13). */
  element: damageTypeSchema.exactOptional(),
  /** Its caster's ability strength, where not the build's: a squadmate's buff (BIBLE §13). */
  abilityStrength: positive.exactOptional(),
});

export const buildSchema = object({
  weaponId: itemIdSchema,
  /** The firing mode the headline numbers are for. Absent: the weapon's first. */
  attackId: slugSchema.exactOptional(),
  modules: list(moduleInstanceSchema),
  /** The Incarnon evolution choices it took, by id, one a tier (BIBLE §14). Absent: none. */
  evolutions: list(itemIdSchema).exactOptional(),
  /** In a fight, an Incarnon gun swaps to its form whenever its gauge fills: guns only (BIBLE §14). */
  incarnonForm: z.boolean().exactOptional(),
  conditionals: conditionalsSchema,
  /** Ids of the elemental modules, first slot first (BIBLE §6). The rest follow as listed above. */
  elementOrder: list(z.string().min(1)),
  /** Replaces the progenitor bonus of a weapon that has one. */
  progenitor: progenitorSchema.exactOptional(),
  /**
   * A melee weapon's combo count (BIBLE §12): `evaluate` counts every hit at it, and a fight starts
   * from it. Absent: the initial combo, which it is never below.
   */
  combo: nonNegative.exactOptional(),
  /**
   * The player's ability strength (BIBLE §13): 1.45 for 145%. Their buffs and exalted weapons scale
   * with it. Absent: 100%.
   */
  abilityStrength: positive.exactOptional(),
  /** Their ability range and duration, for the buffs that scale with them (ABA-642). Absent: 100%. */
  abilityRange: positive.exactOptional(),
  abilityDuration: positive.exactOptional(),
  /** The player's armor, shields and energy, for what scales with them (BIBLE §13). Absent: none. */
  player: playerSchema.exactOptional(),
  /**
   * A sniper rifle's shot combo, the hits on its counter before the shot (BIBLE §4): while aiming,
   * `evaluate` counts every hit at it and one more, the hit's own (T-81), and a fight starts from it.
   * Absent: none.
   */
  sniperCombo: nonNegative.exactOptional(),
  /**
   * A melee rotation (BIBLE §12): attacks until the combo multiplier gets to this, then a heavy one,
   * again and again; `'form'`, one to turn a melee Incarnon form on as it runs out (§14). Absent: none.
   */
  heavyAt: z.union([positiveInt, z.literal('form')]).exactOptional(),
  /**
   * A heavy attack on Tennokai opportunities too, with `heavyAt` or without (BIBLE §12): `true`, on
   * each; `'form'`, only to turn a melee Incarnon form on (§14). Absent: none but `heavyAt`'s.
   */
  heavyOnOpportunity: z.union([z.literal(true), z.literal('form')]).exactOptional(),
  /**
   * A stance in its slot, and the combo of it the build swings (BIBLE §12): with the normal attack,
   * each of the combo's hits is that attack at the hit's multipliers, and the headline is the
   * combo's. With no combo, or another attack, the firing mode swings alone, as with no stance; a
   * combo with another attack warns (ABA-374). Absent: no stance, the firing mode alone.
   */
  stance: object({ id: itemIdSchema, combo: comboInputSchema.exactOptional() }).exactOptional(),
  /**
   * Aiming down sights, which alone switches `whileAiming` on (BIBLE §13): `true` at the weapon's
   * default zoom level, or a zoom level by its magnification (6 for 6x). A scoped weapon's level
   * adds its bonuses (BIBLE §11). Absent or `false`: from the hip.
   */
  aiming: z.union([z.boolean(), positive]).exactOptional(),
  /**
   * Reloading by holstering the weapon (BIBLE §9): where something reloads it while holstered, it
   * is holstered until its magazine is full, in place of the reload. Absent or `false`: it reloads.
   */
  holsterReload: z.boolean().exactOptional(),
  /** In place of reloading, cast a module whose extra hits a reload clears: Resupply (BIBLE §13). */
  reloadByCast: z.boolean().exactOptional(),
});

export type ModuleInstance = z.infer<typeof moduleInstanceSchema>;
