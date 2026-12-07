import type { Attack } from '@abacus/data/schema/attack';

import type { AttackContext, Hook } from './registry';
import { HOOKS } from './registry';

/** A hook that changed an attack, and the fields it changed. */
export type Patched = { readonly id: string; readonly fields: readonly string[] };

type Patching = { readonly attack: Attack; readonly patched: readonly Patched[] };

/** The fields of an attack a hook gave other values. */
const changedFields = (before: Attack, after: Attack): readonly string[] =>
  [...new Set([...Object.keys(before), ...Object.keys(after)])].filter(
    (field) => Reflect.get(before, field) !== Reflect.get(after, field),
  );

/**
 * The attack a shot fires, once the hooks it names patch it in order (BIBLE §14), and those that
 * changed something. A hook the registry lacks changes nothing: `collectEffects` warns of it.
 */
export const patchAttack = (
  attack: Attack,
  { ids, context }: { readonly ids: readonly string[]; readonly context: AttackContext },
  registry: ReadonlyMap<string, Hook> = HOOKS,
): Patching =>
  ids.reduce<Patching>(
    (sofar, id) => {
      const patch = registry.get(id)?.patchAttack;
      if (patch === undefined) return sofar;
      const next = patch(context, sofar.attack);
      const fields = changedFields(sofar.attack, next);
      return {
        attack: next,
        patched: fields.length === 0 ? sofar.patched : [...sofar.patched, { id, fields }],
      };
    },
    { attack, patched: [] },
  );

/** The hooks named that the registry lacks. */
export const unknownHooks = (
  ids: readonly string[],
  registry: ReadonlyMap<string, Hook> = HOOKS,
): readonly string[] => ids.filter((id) => !registry.has(id));
