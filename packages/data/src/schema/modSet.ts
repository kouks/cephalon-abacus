import type { z } from 'zod';

import { effectSchema } from './effect';
import { itemShape, list, object, positiveInt } from './primitives';

/**
 * A mod set (BIBLE §13): how many pieces it has, and what each piece equipped gives, up to all of
 * them. The modules that are its pieces name it in their `set`.
 */
export const modSetSchema = object({
  ...itemShape,
  pieces: positiveInt,
  /** What one piece gives: the build gets them times its pieces. */
  effects: list(effectSchema),
});

export type ModSet = z.infer<typeof modSetSchema>;
