import { useState } from 'react';

import type { Library } from '@abacus/data/load/library';
import type { Module, Polarity } from '@abacus/data/schema/module';
import type { Weapon } from '@abacus/data/schema/weapon';
import { must } from '@abacus/data/assert';

import { emptied, freeSlotFor, inSlot, type Layout, moved, put, SLOT_IDS } from '@/mods/layout';
import type { SlotId } from '@/mods/slots';
import { elementPartsOf, type ModFilter } from '@/mods/pickable';
import { kindOf } from '@/weapons/weaponText';

import { withSlots } from '../builds';
import { formaOf, type SlotOptions, slotStateOf } from '../modSlots';
import type { WeaponSectionProps } from './WeaponSection';

const MOD_SLOTS = SLOT_IDS.filter((slot) => typeof slot === 'number');

/**
 * The slot the picker fills: the one last pressed, or the first empty mod slot. Pressing one opens
 * the picker, showing the mods of its kind, and pressing the arcane opens its dialog.
 */
const useTarget = (props: WeaponSectionProps) => {
  const [pressed, setPressed] = useState<SlotId>();
  const [filter, setFilter] = useState<ModFilter | undefined>('damage');
  const [isPickerOpen, setPickerOpen] = useState(false);
  const [isArcaneOpen, setArcaneOpen] = useState(false);
  const empty = MOD_SLOTS.find((slot) => inSlot(props.build.slots, slot) === undefined);
  const handlePress = (slot: SlotId) => {
    if (slot === 'arcane') {
      setArcaneOpen(true);
      return;
    }
    setPressed(slot);
    setFilter(slot === 'exilus' ? 'exilus' : 'damage');
    setPickerOpen(true);
  };
  const target = pressed ?? empty ?? 0;
  const picker = { isPickerOpen, setPickerOpen, filter, setFilter };
  return { target, handlePress, ...picker, isArcaneOpen, setArcaneOpen };
};

/** Where a picked mod goes: the slot pressed, unless that is the exilus and it isn't an exilus mod. */
const slotFor = (slots: Layout, target: SlotId, mod: Module | undefined) => {
  if (target !== 'exilus' || mod?.exilus === true) return target;
  return mod === undefined ? undefined : freeSlotFor(slots, mod);
};

const handlersOf = ({ build, library, onChange }: WeaponSectionProps, target: SlotId) => {
  const { slots } = build;
  const change = (next: typeof slots) => {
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
    handlePick: (modId: string, rank: number) => {
      const slot = slotFor(slots, target, library.modules.get(modId));
      if (slot !== undefined) change(put(slots, slot, { moduleId: modId, rank }));
    },
    handleArcane: (modId: string, rank: number) => {
      change(put(slots, 'arcane', { moduleId: modId, rank }));
    },
    handleEquip: (modId: string, rank: number) => {
      const mod = library.modules.get(modId);
      const slot = mod === undefined ? undefined : freeSlotFor(slots, mod);
      if (slot !== undefined) change(put(slots, slot, { moduleId: modId, rank }));
    },
  };
};

const modulesIn = (library: Library) => [...library.modules.values()];

/** The weapon's evolutions, written into its build: a weapon without a form shows none. */
const incarnonOf = ({ build, onChange }: WeaponSectionProps, weapon: Weapon) => ({
  weapon,
  evolutions: build.build.evolutions ?? [],
  onEvolutionsChange: (evolutions: readonly string[]) => {
    onChange({ ...build, build: { ...build.build, evolutions } });
  },
});

const gridOf = (weapon: Weapon, options: SlotOptions) => ({
  weapon,
  slots: MOD_SLOTS.map((slot) => slotStateOf(slot, options)),
  exilus: slotStateOf('exilus', options),
  arcane: slotStateOf('arcane', options),
});

/** The weapon, its kind and its firing mode, and its mods by slot, with the picker filling the slot pressed. */
export const useWeaponSection = (props: WeaponSectionProps) => {
  const { build, library, gains, attacks } = props;
  const weapon = must(
    library.weapons.get(build.build.weaponId),
    'The build’s weapon is in the library',
  );
  const { target, handlePress, isPickerOpen, setPickerOpen, filter, setFilter, ...arcane } =
    useTarget(props);
  const polarities = build.polarities ?? {};
  const options = { weapon, layout: build.slots, polarities, library, gains };
  const equipped = SLOT_IDS.flatMap((slot) => slotStateOf(slot, options).equipped?.mod ?? []);
  const attackId = build.build.attackId ?? attacks?.[0]?.attackId ?? '';
  return {
    weapon,
    kind: kindOf(weapon, attackId),
    attacks,
    isStale: props.isStale === true,
    attackId,
    grid: gridOf(weapon, options),
    forma: formaOf(SLOT_IDS, weapon, polarities),
    modules: modulesIn(library),
    parts: elementPartsOf(library.damageTypes),
    equipped,
    handlePress,
    isPickerOpen,
    handlePickerOpen: setPickerOpen,
    filter,
    handleFilter: setFilter,
    isArcaneOpen: arcane.isArcaneOpen,
    handleArcaneOpen: arcane.setArcaneOpen,
    handleAttack: (attackId: string) => {
      props.onChange({ ...build, build: { ...build.build, attackId } });
    },
    ...handlersOf(props, target),
    incarnon: incarnonOf(props, weapon),
  };
};
