import type { Effect } from '@abacus/data/schema/effect';
import type { Slot } from '@abacus/data/schema/weaponClass';

import type { CollectedEffect } from './types';

/** What raises base damage: beside Pressure Point, and an evolution's "Increase Base Damage". */
const BASE: ReadonlySet<string> = new Set(['damage.base', 'base.damage']);

/**
 * Whether an effect raises the base damage of melee weapons alone: it comes from a melee weapon, or a
 * module only they fit (Pressure Point), or it names them alone (Arcane Fury, Steel Charge). The rest
 * are universal (Vex Armor), and reach a `universalDamage` attack too (its flag, ABA-479), as does one
 * that names that flag (Breacher's Opportunity's +80, ABA-482).
 */
const isMeleeOnly = (
  { bucket, filter }: Pick<Effect, 'bucket' | 'filter'>,
  slots: readonly Slot[],
) =>
  BASE.has(bucket) &&
  filter?.attackTags?.includes('universalDamage') !== true &&
  (slots.every((slot) => slot === 'melee') ||
    filter?.attackTags?.every((tag) => tag === 'melee') === true);

/** Effects of a source for these slots, those to melee's base damage alone marked so. */
export const markMeleeOnly = (
  effects: readonly CollectedEffect[],
  slots: readonly Slot[],
): readonly CollectedEffect[] =>
  effects.map((effect) => (isMeleeOnly(effect, slots) ? { ...effect, meleeOnly: true } : effect));
