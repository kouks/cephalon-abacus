import type { Weapon } from '@abacus/data/schema/weapon';

import { type Placed, problemsOf, type SlotKind } from './problems';
import type { SlotId, SlotState } from './slots';

/** A weapon's slots as a grid shows them: 8 mods, the arcane and the exilus. */
export type GridSlots = {
  readonly weapon: Weapon;
  readonly slots: readonly SlotState[];
  readonly exilus: SlotState;
  readonly arcane: SlotState;
};

export type Entry = SlotState & {
  readonly id: SlotId;
  readonly kind: SlotKind;
  readonly label: string;
};

/** Each slot with its id, kind and name, in the grid's order. */
export const entriesOf = ({ slots, arcane, exilus }: GridSlots): readonly Entry[] => [
  ...slots.map((slot, index) => ({
    ...slot,
    id: index,
    kind: 'mod' as const,
    label: `Slot ${String(index + 1)}`,
  })),
  { ...arcane, id: 'arcane', kind: 'arcane', label: 'Arcane' },
  { ...exilus, id: 'exilus', kind: 'exilus', label: 'Exilus' },
];

/** Each entry's problem, if it has one, in the entries' order. */
export const problemsIn = (weapon: Weapon, entries: readonly Entry[]) =>
  problemsOf(
    weapon,
    entries.map(({ kind, equipped }): Placed => ({ kind, mod: equipped?.mod })),
  );

/** Every problem, named by its slot: "Slot 1: Can't go with Amalgam Serration". */
export const listedProblems = (grid: GridSlots) => {
  const entries = entriesOf(grid);
  const problems = problemsIn(grid.weapon, entries);
  return entries.flatMap(({ label }, index) => {
    const problem = problems[index];
    return problem === undefined ? [] : [`${label}: ${problem}`];
  });
};
