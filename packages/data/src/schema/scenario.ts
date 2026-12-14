import { z } from 'zod';

import { conditionalsSchema } from './conditionals';
import { damageTypeSchema } from './damageType';
import { breakableSchema, layerSchema } from './damageTypeRule';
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
import { aimSchema, playerSchema } from './player';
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

const buildSchema = object({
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

/** DoT stacks the build's hits left on the enemy: of one status, by the crit tier of the hit (0 is white). */
const dotStackSchema = object({
  status: slugSchema,
  tier: nonNegativeInt,
  count: positiveInt,
  /** The build whose hits left them, if not the scenario's: their seed and bonuses are its (T-13). */
  build: buildSchema.exactOptional(),
});

const targetSchema = object({
  id: itemIdSchema,
  level: z.int().min(1).max(9999),
  /** More health and shields. It leaves the level alone. */
  steelPath: z.boolean(),
  /** The faction it counts as, for faction mods and weaknesses: Clem's (ABA-186). Absent: its own. */
  faction: slugSchema.exactOptional(),
  modifiers: list(moduleInstanceSchema),
  /** The layer the hits meet. Absent: the first the enemy has left, as on a fresh one (BIBLE §10). */
  layer: layerSchema.exactOptional(),
  /** What it has left of each layer. Absent: all of it. */
  left: z.partialRecord(layerSchema, nonNegative).readonly().exactOptional(),
  /**
   * The layers that broke at this moment, which have none left (BIBLE §10). Broken shields' gate is
   * open: a hit meets them at none, and 5% of what isn't on a weak point reaches health (T-49). A
   * status that gives a proc when a layer breaks gives it: Magnetic's Electricity. Absent: none.
   */
  broken: list(breakableSchema).exactOptional(),
  /** The statuses on it, by their id in statuses.json, and their stacks (BIBLE §8). Absent: none. */
  statuses: z.record(slugSchema, positive).readonly().exactOptional(),
  /**
   * DoT stacks the build's hits left on it, each with the seed of a hit on the part aimed at, of its
   * crit tier (BIBLE §8). `evaluate` shows the pulse that those of a status whose stacks tick together
   * deal (T-51); `simulate` leaves them out, as its own shots make the stacks. Absent: none.
   */
  dots: list(dotStackSchema).exactOptional(),
  /** The types a Sentient adapted to, in order (BIBLE §10): evaluate and a fight start from them. */
  adapted: list(damageTypeSchema).exactOptional(),
  /** What its parts with health of their own have left, by the part's id (BIBLE §11). Absent: all. */
  parts: z.record(slugSchema, nonNegative).readonly().exactOptional(),
});

/** Everything one evaluation needs (BIBLE §15). */
export const scenarioSchema = object({
  build: buildSchema,
  enemy: targetSchema,
  aim: aimSchema,
  distance: nonNegative,
  duration: positive,
  mode: z.enum(['expected', 'montecarlo']),
  seed: z.int().exactOptional(),
  runs: positiveInt.exactOptional(),
  /** The one run to fight, from 0, with every hit and tick traced and no spread (BIBLE §9). */
  run: nonNegativeInt.exactOptional(),
  /** Kills a second elsewhere, which on-kill conditionals count, as this enemy dies once (BIBLE §13). */
  killRate: nonNegative.exactOptional(),
  /** Ability casts a second, which on-cast conditionals count (BIBLE §13). Absent: none. */
  castRate: nonNegative.exactOptional(),
});

export type ModuleInstance = z.infer<typeof moduleInstanceSchema>;
export type Scenario = z.infer<typeof scenarioSchema>;
export type DotStack = z.infer<typeof dotStackSchema>;
