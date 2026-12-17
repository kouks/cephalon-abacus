import { literal, partialRecord } from 'zod';

import type { Library } from '@abacus/data/load/library';
import type { Module } from '@abacus/data/schema/module';
import { type ModuleInstance, moduleInstanceSchema } from '@abacus/data/schema/scenario';

import { isWarframeArcane } from '@/buffs/buffs';
import type { Option } from '@/ui/options';

import { piecesSummaryOf } from './setPieces';

/** Its five Archon Shards' slots (ABA-230). */
export const SHARD_SLOTS = ['shard1', 'shard2', 'shard3', 'shard4', 'shard5'] as const;

/** The aura's slot and the arcanes': a shard's is ShardPicker's (ABA-555). */
export const MOD_SLOTS = ['aura', 'arcane1', 'arcane2'] as const;

/** The Warframe's slots a weapon build has: its aura, two arcanes and five Archon Shards. */
export const WARFRAME_SLOTS = [...MOD_SLOTS, ...SHARD_SLOTS] as const;

export type WarframeSlot = (typeof WARFRAME_SLOTS)[number];

type ShardSlot = (typeof SHARD_SLOTS)[number];

export const isShardSlot = (slot: WarframeSlot): slot is ShardSlot =>
  (SHARD_SLOTS as readonly string[]).includes(slot);

/** What is in each of the Warframe's slots. */
export type WarframeLayout = Readonly<Partial<Record<WarframeSlot, ModuleInstance>>>;

/** A saved build's Warframe. */
export const warframeSchema = partialRecord(literal([...WARFRAME_SLOTS]), moduleInstanceSchema);

export const NONE = 'none';

/** Without what is in the slot. */
export const emptied = (warframe: WarframeLayout, slot: WarframeSlot): WarframeLayout =>
  Object.fromEntries(Object.entries(warframe).filter(([key]) => key !== slot));

/** Its modules in slot order, after the weapon's. */
export const warframeModulesOf = (warframe: WarframeLayout): readonly ModuleInstance[] =>
  WARFRAME_SLOTS.flatMap((slot) => warframe[slot] ?? []);

export type ModSlot = (typeof MOD_SLOTS)[number];

const fits = (slot: ModSlot, module: Module) =>
  slot === 'aura' ? module.kind === 'aura' : isWarframeArcane(module);

/** What a slot can take, by name, after None: not what the other slots have. */
export const warframeOptionsOf = (
  slot: ModSlot,
  warframe: WarframeLayout,
  library: Library,
): readonly Option[] => {
  const taken = WARFRAME_SLOTS.filter((other) => other !== slot).map(
    (other) => warframe[other]?.moduleId,
  );
  const modules = [...library.modules.values()]
    .filter((module) => fits(slot, module) && !taken.includes(module.id))
    .sort((a, b) => a.name.localeCompare(b.name));
  return [{ id: NONE, label: 'None' }, ...modules.map(({ id, name }) => ({ id, label: name }))];
};

/** "5 shards", or none for none. */
const shardsSummaryOf = (warframe: WarframeLayout) => {
  const count = SHARD_SLOTS.filter((slot) => warframe[slot] !== undefined).length;
  if (count === 0) return [];
  return [count === 1 ? '1 shard' : `${String(count)} shards`];
};

/**
 * What the band says: "Corrosive Projection · Arcane Tempo · 5 shards · Vigilante Set ×2", or "No
 * aura, arcanes or shards".
 */
export const warframeSummaryOf = (
  warframe: WarframeLayout,
  library: Library,
  pieces: readonly ModuleInstance[] = [],
) => {
  const names = WARFRAME_SLOTS.filter((slot) => !isShardSlot(slot)).flatMap((slot) => {
    const moduleId = warframe[slot]?.moduleId;
    return moduleId === undefined ? [] : [library.modules.get(moduleId)?.name ?? moduleId];
  });
  const all = [...names, ...shardsSummaryOf(warframe), ...piecesSummaryOf(pieces, library)];
  return all.length === 0 ? 'No aura, arcanes or shards' : all.join(' · ');
};
