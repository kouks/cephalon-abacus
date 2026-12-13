import type { Module, Polarity } from '@abacus/data/schema/module';

import { emptied, freeSlotFor, inSlot, type Layout, moved, put } from '@/mods/layout';
import type { SlotId } from '@/mods/slots';

import { withSlots } from './builds';
import type { WeaponSectionProps } from './WeaponSection/WeaponSection';

/** Where a picked mod goes: the slot pressed, unless that is the exilus and it isn't an exilus mod. */
const slotFor = (slots: Layout, target: SlotId, mod: Module | undefined) => {
  if (target !== 'exilus' || mod?.exilus === true) return target;
  return mod === undefined ? undefined : freeSlotFor(slots, mod);
};

/** Where a pick goes, and what is told once it is in. */
export type Target = {
  readonly slot: SlotId;
  readonly onPicked: (slots: Layout, slot: SlotId) => void;
};

/** What the pickers put in: a mod where the picker fills, the arcane, a mod in a free slot. */
const pickersOf = (
  { build, library }: WeaponSectionProps,
  change: (next: Layout) => void,
  target: Target,
) => {
  const { slots } = build;
  const isOn = (modId: string) => Object.values(slots).some((on) => on?.moduleId === modId);
  /** Puts a module in a free slot, as the game's Equip does: false where none is free. */
  const putOn = (mod: Module, rank: number) => {
    if (isOn(mod.id)) return true;
    const slot = freeSlotFor(slots, mod);
    if (slot !== undefined) change(put(slots, slot, { moduleId: mod.id, rank }));
    return slot !== undefined;
  };
  return {
    handlePick: (modId: string, rank: number) => {
      const slot = slotFor(slots, target.slot, library.modules.get(modId));
      if (slot === undefined) return;
      const next = put(slots, slot, { moduleId: modId, rank });
      change(next);
      target.onPicked(next, slot);
    },
    handleArcane: (modId: string, rank: number) => {
      change(put(slots, 'arcane', { moduleId: modId, rank }));
    },
    handleEquip: (modId: string, rank: number) => {
      const mod = library.modules.get(modId);
      if (mod !== undefined) putOn(mod, rank);
    },
    putOn,
    /** Takes a module out of every slot that has it: a riven deleted (ABA-352). */
    unequip: (modId: string) => {
      if (isOn(modId))
        change(
          Object.fromEntries(Object.entries(slots).filter(([, on]) => on?.moduleId !== modId)),
        );
    },
  };
};

/** What the weapon section's slots and pickers do to the build's layout. */
export const handlersOf = (props: WeaponSectionProps, target: Target) => {
  const { build, library, onChange } = props;
  const { slots } = build;
  const change = (next: Layout) => {
    onChange(withSlots(build, next));
  };
  const rankOf = (modId: string, rank: number | undefined) =>
    rank ?? library.modules.get(modId)?.rank?.max ?? 0;
  return {
    handleDrop: (slot: SlotId, modId: string, rank: number | undefined) => {
      change(put(slots, slot, { moduleId: modId, rank: rankOf(modId, rank) }));
    },
    handleRemove: (slot: SlotId) => {
      change(emptied(slots, slot));
    },
    handleMove: (from: SlotId, to: SlotId) => {
      change(moved(slots, from, to));
    },
    handlePolarize: (slot: SlotId, polarity: Polarity | 'none') => {
      onChange({ ...build, polarities: { ...build.polarities, [String(slot)]: polarity } });
    },
    handleRank: (slot: SlotId, rank: number) => {
      const instance = inSlot(slots, slot);
      if (instance !== undefined) change(put(slots, slot, { ...instance, rank }));
    },
    ...pickersOf(props, change, target),
  };
};
