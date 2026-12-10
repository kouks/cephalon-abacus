import { useState } from 'react';

import type { Library } from '@abacus/data/load/library';
import type { Polarity } from '@abacus/data/schema/module';
import { must } from '@abacus/data/assert';

import { emptied, freeSlotFor, inSlot, moved, put, SLOT_IDS } from '@/mods/layout';
import type { SlotId } from '@/mods/slots';
import { elementPartsOf } from '@/mods/pickable';

import { withSlots } from '../builds';
import { formaOf, kindOf, slotStateOf } from '../modSlots';
import type { WeaponSectionProps } from './WeaponSection';

const MOD_SLOTS = SLOT_IDS.filter((slot) => typeof slot === 'number');

/** The slot the picker fills: the one last pressed, or the first empty mod slot. Pressing one opens the picker. */
const useTarget = (props: WeaponSectionProps) => {
  const [pressed, setPressed] = useState<SlotId>();
  const [isPickerOpen, setPickerOpen] = useState(true);
  const empty = MOD_SLOTS.find((slot) => inSlot(props.build.slots, slot) === undefined);
  const handlePress = (slot: SlotId) => {
    setPressed(slot);
    setPickerOpen(true);
  };
  return { target: pressed ?? empty ?? 0, handlePress, isPickerOpen, setPickerOpen };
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
      change(put(slots, target, { moduleId: modId, rank }));
    },
    handleEquip: (modId: string, rank: number) => {
      const mod = library.modules.get(modId);
      const slot = mod === undefined ? undefined : freeSlotFor(slots, mod);
      if (slot !== undefined) change(put(slots, slot, { moduleId: modId, rank }));
    },
  };
};

const modulesIn = (library: Library) => [...library.modules.values()];

/** The weapon and its firing mode, and its mods by slot, with the picker filling the slot pressed. */
export const useWeaponSection = (props: WeaponSectionProps) => {
  const { build, library, gains, attacks } = props;
  const weapon = must(
    library.weapons.get(build.build.weaponId),
    'The build’s weapon is in the library',
  );
  const { target, handlePress, isPickerOpen, setPickerOpen } = useTarget(props);
  const polarities = build.polarities ?? {};
  const options = { weapon, layout: build.slots, polarities, library, gains };
  const equipped = SLOT_IDS.flatMap((slot) => slotStateOf(slot, options).equipped?.mod ?? []);
  return {
    weapon,
    attacks,
    isStale: props.isStale === true,
    attackId: build.build.attackId ?? attacks?.[0]?.attackId ?? '',
    grid: {
      weapon,
      slots: MOD_SLOTS.map((slot) => slotStateOf(slot, options)),
      exilus: slotStateOf('exilus', options),
      arcane: slotStateOf('arcane', options),
    },
    forma: formaOf(SLOT_IDS, weapon, polarities),
    modules: modulesIn(library),
    parts: elementPartsOf(library.damageTypes),
    equipped,
    kind: kindOf(target),
    handlePress,
    isPickerOpen,
    handlePickerOpen: setPickerOpen,
    handleAttack: (attackId: string) => {
      props.onChange({ ...build, build: { ...build.build, attackId } });
    },
    ...handlersOf(props, target),
  };
};
