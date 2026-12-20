import { z } from 'zod';

import { triggerSchema } from './condition';
import { object, positive } from './primitives';

/**
 * Rounds a module puts back in the gun's magazine each time its trigger is met, without a reload
 * (BIBLE §14, ABA-559): an instant reload's all of them, Galvanic Reload's one.
 */
export const refillSchema = object({
  trigger: triggerSchema,
  /** How likely each trigger is to give them. Absent: always. */
  chance: z.number().positive().max(1).exactOptional(),
  /** Absent: a full magazine. */
  rounds: positive.exactOptional(),
});

export type Refill = z.infer<typeof refillSchema>;
