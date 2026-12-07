import type { Attack } from '@abacus/data/schema/attack';

import { kohmSpool } from './kohmSpool';

/** What a hook reads of where an attack is fired. */
export type AttackContext = {
  /** Which shot it is since the reload, from 0. Absent: settled, as the closed form counts it. */
  readonly shot?: number;
};

/**
 * A mechanic effects can't express (BIBLE §14). It reads a context and returns changes, never
 * mutating either: `patchAttack` gives the attack a shot fires in place of the weapon's.
 */
export type Hook = { readonly patchAttack?: (context: AttackContext, attack: Attack) => Attack };

/** Every hook, by the id weapons and modules name it by. */
export const HOOKS: ReadonlyMap<string, Hook> = new Map<string, Hook>([
  ['weapon.kohm.spool', { patchAttack: kohmSpool }],
]);
