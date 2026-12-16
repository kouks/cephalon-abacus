import type { Library } from '@abacus/data/load/library';
import type { ModuleInstance } from '@abacus/data/schema/scenario';

/** A set whose bonus reaches the weapon, and its Warframe pieces by id (ABA-531). */
export type WarframeSet = {
  readonly id: string;
  readonly name: string;
  readonly pieces: readonly string[];
};

/** The sets with Warframe pieces whose bonus reaches the weapon, by name. */
export const warframeSetsOf = (library: Library): readonly WarframeSet[] => {
  const pieces = [...library.modules.values()].filter(
    ({ set, compat }) => set !== undefined && compat.slots.includes('warframe'),
  );
  return [...library.sets.values()]
    .filter(({ effects }) => effects.length > 0)
    .map(({ id, name }) => ({
      id,
      name,
      pieces: pieces.filter(({ set }) => set === id).map((piece) => piece.id),
    }))
    .filter((set) => set.pieces.length > 0)
    .sort((a, b) => a.name.localeCompare(b.name));
};

/** How many of the set's pieces the Warframe wears. */
export const wornOf = (pieces: readonly ModuleInstance[], set: WarframeSet) =>
  pieces.filter(({ moduleId }) => set.pieces.includes(moduleId)).length;

/** The pieces worn with this many of the set's, its first ones, and the other sets' as they were. */
export const wearing = (
  pieces: readonly ModuleInstance[],
  set: WarframeSet,
  count: number,
): readonly ModuleInstance[] => [
  ...pieces.filter(({ moduleId }) => !set.pieces.includes(moduleId)),
  ...set.pieces.slice(0, count).map((moduleId) => ({ moduleId })),
];

/** Each set the Warframe wears pieces of, with how many: "Vigilante Set ×2". */
export const piecesSummaryOf = (pieces: readonly ModuleInstance[], library: Library) =>
  warframeSetsOf(library).flatMap((set) => {
    const worn = wornOf(pieces, set);
    return worn === 0 ? [] : [`${set.name} ×${String(worn)}`];
  });
