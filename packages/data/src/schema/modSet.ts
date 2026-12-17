import type { z } from 'zod';

import { effectSchema } from './effect';
import { itemShape, list, object, positive, positiveInt } from './primitives';

/**
 * A mod set (BIBLE §13): how many pieces it has, and what each piece equipped gives, up to all of
 * them. The modules that are its pieces name it in their `set`.
 */
export const modSetSchema = object({
  ...itemShape,
  pieces: positiveInt,
  /** What one piece gives: the build gets them times its pieces. */
  effects: list(effectSchema),
  /**
   * How much stronger its pieces' own effects are once all of them are equipped: 0.25 is 25%, as the
   * Sacrificial and Kinbound sets give (ABA-514). Absent: none.
   */
  boost: positive.optional(),
});

export type ModSet = z.infer<typeof modSetSchema>;
