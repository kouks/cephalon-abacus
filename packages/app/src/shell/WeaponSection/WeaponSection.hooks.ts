import { useState } from 'react';

import type { Progenitor } from '@abacus/data/schema/progenitor';
import type { Weapon } from '@abacus/data/schema/weapon';
import { must } from '@abacus/data/assert';
import { withModuleAttacks } from '@abacus/data/load/moduleAttacks';

import { patchedBuild } from '@/combat/combat';
import { takesRivens } from '@/mods/fits';
import { inSlot, type Layout, SLOT_IDS } from '@/mods/layout';
import type { SlotId } from '@/mods/slots';
import { elementPartsOf, type ModFilter } from '@/mods/pickable';
import { readWords } from '@/ocr/readText';
import { carriesValence, valenceOptionsOf } from '@/weapons/valence';
import { kindOf } from '@/weapons/weaponText';

import { meleePartsOf } from '../meleeButton';
import { formaOf, gridOf, MOD_SLOTS, slotStateOf } from '../modSlots';
import { rivenDialogOf } from '../rivenDialog';
import { handlersOf } from '../slotHandlers';
import type { WeaponSectionProps } from './WeaponSection';

/**
 * The slot the picker fills: the one last pressed, or the first empty mod slot. Pressing one opens
 * the picker, showing the mods of its kind, and pressing the arcane opens its dialog. A pick moves
 * on to the first empty slot, but stays where the grid is full, so the next replaces it again
 * (ABA-301). While the picker is open, the slot it fills next is marked.
 */
const useTarget = (props: WeaponSectionProps, setArcaneOpen: (isOpen: boolean) => void) => {
  const [pressed, setPressed] = useState<SlotId>();
  const [filter, setFilter] = useState<ModFilter | undefined>('damage');
  const [isPickerOpen, setPickerOpen] = useState(false);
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
  const handlePicked = (slots: Layout, slot: SlotId) => {
    // A mod the exilus can't take went elsewhere: the exilus is still to fill.
    if (pressed !== undefined && slot !== pressed) return;
    const isFull = MOD_SLOTS.every((each) => inSlot(slots, each) !== undefined);
    setPressed(isFull ? slot : undefined);
    if (!isFull && slot === 'exilus') setFilter('damage');
  };
  const target = { slot: pressed ?? empty ?? 0, onPicked: handlePicked };
  const next = isPickerOpen ? (pressed ?? empty) : undefined;
  const picker = { isPickerOpen, handlePickerOpen: setPickerOpen, filter, handleFilter: setFilter };
  return { target, next, handlePress, ...picker };
};

/** The section's dialogs: the arcanes', Add riven's and Import's (ABA-109). */
const useDialogs = () => {
  const [isArcaneOpen, setArcaneOpen] = useState(false);
  const [isRivenOpen, setRivenOpen] = useState(false);
  const [isImportOpen, setImportOpen] = useState(false);
  return {
    isArcaneOpen,
    handleArcaneOpen: setArcaneOpen,
    isRivenOpen,
    handleRivenOpen: setRivenOpen,
    isImportOpen,
    handleImportOpen: setImportOpen,
  };
};

/** The buttons at the capacity line's end: Add riven, where the game has rivens for it, and Import. */
const buttonsOf = (weapon: Weapon, dialogs: ReturnType<typeof useDialogs>) => {
  const riven = {
    icon: 'plus',
    label: 'Add riven',
    onPress: () => {
      dialogs.handleRivenOpen(true);
    },
  } as const;
  const importing = {
    icon: 'upload',
    label: 'Import',
    'data-tutorial': 'import',
    onPress: () => {
      dialogs.handleImportOpen(true);
    },
  } as const;
  return takesRivens(weapon) ? [riven, importing] : [importing];
};

/** The weapon's evolutions, written into its build: a weapon without a form shows none. */
const incarnonOf = ({ build, onChange }: WeaponSectionProps, weapon: Weapon) => ({
  weapon,
  evolutions: build.build.evolutions ?? [],
  onEvolutionsChange: (evolutions: readonly string[]) => {
    onChange({ ...build, build: { ...build.build, evolutions } });
  },
});

/** A Kuva, Tenet or Coda weapon's bonus element, the build's or else its own, written into the build. */
const valenceOf = ({ build, onChange }: WeaponSectionProps, weapon: Weapon) => {
  if (!carriesValence(weapon)) return undefined;
  const value = build.build.progenitor ?? weapon.progenitor;
  return {
    options: valenceOptionsOf(weapon),
    ...(value !== undefined && { value }),
    onChange: (progenitor: Progenitor | undefined) => {
      onChange({ ...build, build: patchedBuild(build.build, { progenitor }) });
    },
  };
};

/** The weapon, its kind and its firing mode, and its mods by slot, with the picker filling the slot pressed. */
export const useWeaponSection = (props: WeaponSectionProps) => {
  const { build, library, gains, attacks } = props;
  const { weaponId, modules } = build.build;
  const own = must(library.weapons.get(weaponId), 'The build’s weapon is in the library');
  const weapon = withModuleAttacks(own, modules, library);
  const dialogs = useDialogs();
  const { target, next, ...picker } = useTarget(props, dialogs.handleArcaneOpen);
  const polarities = build.polarities ?? {};
  const options = { weapon, layout: build.slots, polarities, library, gains, modules };
  const equipped = SLOT_IDS.flatMap((slot) => slotStateOf(slot, options).equipped?.mod ?? []);
  const attackId = build.build.attackId ?? attacks?.[0]?.attackId ?? '';
  const handlers = handlersOf(props, target);
  return {
    weapon,
    kind: kindOf(weapon, attackId),
    attacks,
    isStale: props.isStale === true,
    attackId,
    grid: gridOf(options, next),
    forma: formaOf(SLOT_IDS, weapon, polarities),
    buttons: buttonsOf(weapon, dialogs),
    modules: [...library.modules.values()],
    parts: elementPartsOf(library.damageTypes),
    equipped,
    ...picker,
    ...dialogs,
    handleAttack: (attackId: string) => {
      props.onChange({ ...build, build: { ...build.build, attackId } });
    },
    ...handlers,
    riven: rivenDialogOf({ ...props, weapon, ...handlers }),
    importing: { library, build, onReplace: props.onChange, readWords },
    incarnon: incarnonOf(props, weapon),
    valence: valenceOf(props, weapon),
    ...meleePartsOf(props, weapon),
  };
};
