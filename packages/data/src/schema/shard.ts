import { z } from 'zod';

import { object } from './primitives';

/** An Archon Shard's colour (the wiki's Archon Shard page). */
export const shardColourSchema = z.enum([
  'crimson',
  'amber',
  'azure',
  'violet',
  'topaz',
  'emerald',
]);

/**
 * What an Archon Shard is: its colour, which Violet's Electricity counts (`shardsOf:<colour>`), and
 * whether it is Tauforged, half as much again.
 */
export const shardSchema = object({
  colour: shardColourSchema,
  tauforged: z.literal(true).exactOptional(),
});

export type ShardColour = z.infer<typeof shardColourSchema>;
