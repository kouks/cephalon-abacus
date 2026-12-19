import { z } from 'zod';

import type { Role } from './enemy';
import { itemIdSchema, nonNegative, object, positive, positiveInt } from './primitives';

/** The formation presets a group stands in (BIBLE §18). The engine lays each out. */
export const FORMATIONS = ['hallway', 'single-file', 'spread', 'packs', 'huddle'] as const;

/** Value targeting's order of the roles (BIBLE §18): Eximus first, then heavies, then the rest. */
export const VALUE_ORDER: readonly Role[] = ['eximus', 'heavy', 'fodder'];

/** The most enemies a group holds. */
export const MOST_IN_GROUP = 40;

/** Some of a group's enemies: so many of them, or a share of what the counts leave. */
const rosterEntrySchema = z.union([
  object({ id: itemIdSchema, count: positiveInt }),
  object({ id: itemIdSchema, share: positive }),
]);

/** An enemy a case places outright, in metres: the player at the origin, facing along y. */
const placedSchema = object({ id: itemIdSchema, x: z.number(), y: z.number() });

/** Which enemy the fight takes next (BIBLE §18). */
const targetingSchema = z.discriminatedUnion('rule', [
  /** By role, in the library's order, the nearest first within each. */
  object({ rule: z.literal('value') }),
  /** The one with the most others alive within the radius, in metres; the nearest on a tie. */
  object({ rule: z.literal('density'), radius: positive }),
]);

const picking = {
  targeting: targetingSchema,
  /** Seconds from a kill to the next shot, at the next target. Absent: 0.5. */
  retarget: nonNegative.exactOptional(),
};

type Roster = readonly ({ readonly count: number } | { readonly share: number })[];

/** The counts leave room for the shares, or add up to the group when there are none. */
const fits = ({ roster, count }: { readonly roster: Roster; readonly count: number }) => {
  const counted = roster.reduce((sum, each) => sum + ('count' in each ? each.count : 0), 0);
  const isShared = roster.some((each) => 'share' in each);
  return isShared ? counted <= count : counted === count;
};

/** A preset's enemies: how many, and which, at the places the engine lays out. */
const formedSchema = object({
  formation: z.enum(FORMATIONS),
  count: z.int().min(1).max(MOST_IN_GROUP),
  roster: z.array(rosterEntrySchema).min(1).readonly(),
  ...picking,
}).refine(fits, {
  error: "The roster's counts must add up to the group's, or leave some for its shares",
  path: ['roster'],
});

/** Enemies at measured places, for an in-game test. */
const placedGroupSchema = object({
  placed: z.array(placedSchema).min(1).max(MOST_IN_GROUP).readonly(),
  ...picking,
});

/**
 * Enemies fought one after another (BIBLE §18): each at the scenario's enemy's level, Steel Path,
 * modifiers and statuses, with its own faction, layers and parts.
 */
export const groupSchema = z.union([formedSchema, placedGroupSchema]);

export type Group = z.infer<typeof groupSchema>;
export type Formed = z.infer<typeof formedSchema>;
export type Formation = Formed['formation'];
export type RosterEntry = Formed['roster'][number];
export type Placed = z.infer<typeof placedSchema>;
