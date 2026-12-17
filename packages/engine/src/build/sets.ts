import type { Library } from '@abacus/data/load/library';
import type { ModSet } from '@abacus/data/schema/modSet';
import type { Module } from '@abacus/data/schema/module';

import type { Equipped } from './equip';

/** A set the build has pieces of, and how many count: no more than it has (BIBLE §13). */
export type Worn = { readonly set: ModSet; readonly count: number };

/** The sets the equipped modules are pieces of, each with the pieces that count. */
export const setsWorn = (equipped: readonly Equipped[], sets: Library['sets']): readonly Worn[] => {
  const counts = new Map<string, number>();
  for (const { module } of equipped) {
    if (module.set !== undefined) counts.set(module.set, (counts.get(module.set) ?? 0) + 1);
  }
  return [...counts].flatMap(([id, count]) => {
    const set = sets.get(id);
    return set === undefined ? [] : [{ set, count: Math.min(count, set.pieces) }];
  });
};

/**
 * What a module's set multiplies its effects by: 1 + the set's `boost` once all its pieces count, else
 * 1 (ABA-514, T-133).
 */
export const boostOf = ({ set: id }: Module, worn: readonly Worn[]) => {
  const found = worn.find(({ set }) => set.id === id);
  if (found === undefined || found.count < found.set.pieces) return 1;
  return 1 + (found.set.boost ?? 0);
};
