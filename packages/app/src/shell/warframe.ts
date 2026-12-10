import type { Library } from '@abacus/data/load/library';
import type { Module } from '@abacus/data/schema/module';
import type { ModuleInstance } from '@abacus/data/schema/scenario';

import { isWarframeArcane } from '@/buffs/buffs';
import type { Option } from '@/ui/options';

/** The Warframe's slots a weapon build has: its aura and two arcanes. Archon Shards come later. */
export const WARFRAME_SLOTS = ['aura', 'arcane1', 'arcane2'] as const;

export type WarframeSlot = (typeof WARFRAME_SLOTS)[number];

/** What is in each of the Warframe's slots. */
export type WarframeLayout = Readonly<Partial<Record<WarframeSlot, ModuleInstance>>>;

export const NONE = 'none';

/** Without what is in the slot. */
export const emptied = (warframe: WarframeLayout, slot: WarframeSlot): WarframeLayout =>
  Object.fromEntries(Object.entries(warframe).filter(([key]) => key !== slot));

/** Its modules in slot order, after the weapon's. */
export const warframeModulesOf = (warframe: WarframeLayout): readonly ModuleInstance[] =>
  WARFRAME_SLOTS.flatMap((slot) => warframe[slot] ?? []);

const FITS: Readonly<Record<WarframeSlot, (module: Module) => boolean>> = {
  aura: (module) => module.kind === 'aura',
  arcane1: isWarframeArcane,
  arcane2: isWarframeArcane,
};

/** What a slot can take, by name, after None: not what the other slots have. */
export const warframeOptionsOf = (
  slot: WarframeSlot,
  warframe: WarframeLayout,
  library: Library,
): readonly Option[] => {
  const taken = WARFRAME_SLOTS.filter((other) => other !== slot).map(
    (other) => warframe[other]?.moduleId,
  );
  const modules = [...library.modules.values()]
    .filter((module) => FITS[slot](module) && !taken.includes(module.id))
    .sort((a, b) => a.name.localeCompare(b.name));
  return [{ id: NONE, label: 'None' }, ...modules.map(({ id, name }) => ({ id, label: name }))];
};

const countOf = (count: number, noun: string) =>
  count === 0 ? `no ${noun}s` : `${String(count)} ${noun}${count === 1 ? '' : 's'}`;

/** What a folded section says: "Corrosive Projection, 2 arcanes", or "No aura, no arcanes". */
export const warframeSummaryOf = (warframe: WarframeLayout, library: Library) => {
  const aura =
    warframe.aura === undefined ? undefined : library.modules.get(warframe.aura.moduleId);
  const arcanes = [warframe.arcane1, warframe.arcane2].filter((each) => each !== undefined).length;
  return `${aura?.name ?? 'No aura'}, ${countOf(arcanes, 'arcane')}`;
};
