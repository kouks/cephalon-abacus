import { z } from 'zod';

import { buildSchema, moduleInstanceSchema } from './build';
import { damageTypeSchema } from './damageType';
import { breakableSchema, layerSchema } from './damageTypeRule';
import { groupSchema } from './group';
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
import { aimSchema } from './player';

export { moduleInstanceSchema };
export type { ModuleInstance } from './build';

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
  /**
   * Kills a second elsewhere, which on-kill conditionals count, as this enemy dies once (BIBLE §13).
   * A group's own kills take its place (BIBLE §18).
   */
  killRate: nonNegative.exactOptional(),
  /** Ability casts a second, which on-cast conditionals count (BIBLE §13). Absent: none. */
  castRate: nonNegative.exactOptional(),
  /** Enemies to fight one after another, at the enemy's level (BIBLE §18). Absent: the enemy alone. */
  group: groupSchema.exactOptional(),
});

export type Scenario = z.infer<typeof scenarioSchema>;
export type DotStack = z.infer<typeof dotStackSchema>;
