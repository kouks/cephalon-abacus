import { z } from 'zod';

import { damageTypeSchema } from './damageType';
import { list, object, positive, positiveInt } from './primitives';

/**
 * What switches a conditional on (BIBLE §13). How many status types are on the target, or the combo
 * tier, are not triggers but variables an effect's value scales with (`statusType`, `comboTier`).
 */
const namedTriggerSchema = z.enum([
  'always',
  'onKill',
  'onHeadshot',
  'onWeakPointHit',
  'onWeakPointKill',
  'onCrit',
  'onReload',
  'onShieldBreak',
  'whileAiming',
  'incarnonFormActive',
]);

export const triggerSchema = z.union(
  [namedTriggerSchema, z.templateLiteral(['onStatus:', damageTypeSchema])],
  { error: 'Expected a trigger, e.g. "onKill" or "onStatus:cold"' },
);

/** When an effect applies (BIBLE §13). Fields only: the engine gives them meaning. */
export const conditionSchema = object({
  trigger: triggerSchema,
  /** What has to hold as well: Galvanized Scope counts its hits only while aiming. */
  requires: list(triggerSchema).exactOptional(),
  target: z.enum(['self', 'enemy']),
  stacks: object({
    max: positiveInt,
    perTrigger: positiveInt,
    /** Whether a stack timer running out removes every stack or one. */
    decay: z.enum(['all', 'one']),
    duration: positive,
  }).exactOptional(),
});

export type Trigger = z.infer<typeof triggerSchema>;
export type Condition = z.infer<typeof conditionSchema>;
