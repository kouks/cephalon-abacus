import { z } from 'zod';

import { damageTypeSchema } from './damageType';
import { list, object, positive, positiveInt } from './primitives';

/**
 * What switches a conditional on (BIBLE §13). How many status types are on the target, or the combo
 * tier, are not triggers but variables an effect's value scales with (`statusType`, `comboTier`).
 * A fight never meets `onDamaged`, `onMeleeKill`, `onWallLatch` or `onFinisherKill`: they stay as the
 * scenario sets them.
 */
const namedTriggerSchema = z.enum([
  'always',
  'onKill',
  'onHeadshot',
  'onWeakPointHit',
  'onWeakPointKill',
  'onCrit',
  /** A hit that neither crits nor procs a status: Laetum's Overwhelming Attrition. */
  'onPlainHit',
  'onReload',
  'onShieldBreak',
  'onDamaged',
  'onMeleeKill',
  'onWallLatch',
  'onFinisherKill',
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
    /** How likely each trigger is to give them: Arcane Rage's 15% of headshots. Absent: always. */
    chance: z.number().positive().max(1).exactOptional(),
    /**
     * How stacks run out: `one`, each on its own timer; `all`, a new one renews them all and they go
     * together; `stepped`, a new one renews them all and they go one at a time, the timer starting
     * again after each (the Galvanized pages).
     */
    decay: z.enum(['all', 'one', 'stepped']),
    /** Seconds. Absent: for the rest of the mission (Melee Crescendo). */
    duration: positive.exactOptional(),
  }).exactOptional(),
});

export type Trigger = z.infer<typeof triggerSchema>;
export type Condition = z.infer<typeof conditionSchema>;
