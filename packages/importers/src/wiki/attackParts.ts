import { DAMAGE_TYPES } from '@abacus/data/schema/damageType';
import type { DamageType } from '@abacus/data/schema/damageType';

import type { LuaTable } from './lua';
import type { Notes } from './read';
import { listAt, slugOf, tableAt } from './read';
import { ANIMATION_PROCS, PROC_STATUSES } from './vocabulary';

/** The library's id for an attack: `normal` for the wiki's "Normal Attack". */
export const attackIdOf = (name: string): string =>
  name === 'Normal Attack' ? 'normal' : slugOf(name);

const isDamageType = (type: string): type is DamageType =>
  (DAMAGE_TYPES as readonly string[]).includes(type);

export const damageOf = (attack: LuaTable, notes: Notes) =>
  Object.fromEntries(
    Object.entries(tableAt(attack, 'Damage') ?? {}).flatMap(([type, amount]) => {
      const id = type.toLowerCase();
      if (isDamageType(id) && typeof amount === 'number') return [[id, amount] as const];
      notes.add(`Damage.${type}`, amount);
      return [];
    }),
  );

/** What is left of the damage, as the wiki writes the decimal: 1 − 0.8 is 0.2, not 0.19999…. */
export const leftAfter = (reduction: number) => Math.round((1 - reduction) * 1e6) / 1e6;

/** The statuses it always inflicts, by their ids in statuses.json. */
export const forcedOf = (
  attack: LuaTable,
  { procs, notes }: { readonly procs: ReadonlyMap<string, string>; readonly notes: Notes },
) => {
  const counts = new Map<string, number>();
  const forced = listAt(attack, 'ForcedProcs').filter(
    (name) => typeof name !== 'string' || !ANIMATION_PROCS.includes(name),
  );
  for (const name of forced) {
    const status =
      typeof name === 'string' ? (PROC_STATUSES[name] ?? procs.get(name.toLowerCase())) : undefined;
    if (status === undefined) notes.add('ForcedProcs', name);
    else counts.set(status, (counts.get(status) ?? 0) + 1);
  }
  return counts.size === 0
    ? {}
    : { forcedProcs: [...counts].map(([status, count]) => ({ status, count })) };
};
