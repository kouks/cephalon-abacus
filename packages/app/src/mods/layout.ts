import type { Library } from '@abacus/data/load/library';
import type { Module } from '@abacus/data/schema/module';
import type { ModuleInstance } from '@abacus/data/schema/scenario';
import type { Weapon } from '@abacus/data/schema/weapon';

import { fits } from './fits';
import type { SlotId } from './slots';

/** What is in each slot, by its id as text: "0" to "7", "exilus" and "arcane". */
export type Layout = Readonly<Partial<Record<string, ModuleInstance>>>;

/** The slots in the order the game combines their elements: the 8, then exilus, then arcane. */
export const SLOT_IDS: readonly SlotId[] = [0, 1, 2, 3, 4, 5, 6, 7, 'exilus', 'arcane'];

export const inSlot = (layout: Layout, slot: SlotId) => layout[String(slot)];

/** The build's modules in slot order, for the scenario. */
export const modulesOf = (layout: Layout): readonly ModuleInstance[] =>
  SLOT_IDS.flatMap((slot) => inSlot(layout, slot) ?? []);

export const put = (layout: Layout, slot: SlotId, instance: ModuleInstance): Layout => ({
  ...layout,
  [String(slot)]: instance,
});

export const emptied = (layout: Layout, slot: SlotId): Layout =>
  Object.fromEntries(Object.entries(layout).filter(([key]) => key !== String(slot)));

/** A mod moved to another slot, or the two swapped where that one has a mod. */
export const moved = (layout: Layout, from: SlotId, to: SlotId): Layout => {
  const moving = inSlot(layout, from);
  const there = inSlot(layout, to);
  if (moving === undefined) return layout;
  const left = there === undefined ? emptied(layout, from) : put(layout, from, there);
  return put(left, to, moving);
};

/** Where a right-clicked module goes: an arcane to its slot, a mod to the first free one. */
export const freeSlotFor = (layout: Layout, mod: Module): SlotId | undefined => {
  const free = (slot: SlotId) => inSlot(layout, slot) === undefined;
  if (mod.kind === 'arcane') return free('arcane') ? 'arcane' : undefined;
  const slot = SLOT_IDS.find((id) => typeof id === 'number' && free(id));
  if (slot !== undefined) return slot;
  return mod.exilus === true && free('exilus') ? 'exilus' : undefined;
};

/** Whether what a build has fits a weapon: a mod, an arcane or a buff. */
export const isFitting =
  (weapon: Weapon, library: Library) =>
  (instance: ModuleInstance | undefined): boolean => {
    const mod = instance === undefined ? undefined : library.modules.get(instance.moduleId);
    return mod !== undefined && fits(mod, weapon);
  };

/** The layout on another weapon: the modules that don't fit it come out. */
export const fittingOn = (layout: Layout, weapon: Weapon, library: Library): Layout => {
  const isOn = isFitting(weapon, library);
  return Object.fromEntries(Object.entries(layout).filter(([, instance]) => isOn(instance)));
};
