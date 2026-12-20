import type { Library } from '@abacus/data/load/library';
import type { Module, Polarity } from '@abacus/data/schema/module';
import type { ModuleInstance } from '@abacus/data/schema/scenario';
import type { Weapon } from '@abacus/data/schema/weapon';

import { formatBonus } from '@/format/numbers';
import { inSlot, type Layout, SLOT_IDS } from '@/mods/layout';
import type { SlotId, SlotState } from '@/mods/slots';

/**
 * Each module's gain in words, by its id: the expected fight's DPS over its DPS without it; and
 * whether the build's gains are being fought, those by id an older build's, if any (ABA-462).
 */
export type Gains = { readonly byId: ReadonlyMap<string, string>; readonly isPending?: boolean };

/**
 * "+165%" for each of the build's modules, from the fight's DPS and its DPS without each in turn
 * (ABA-462): none where a fight has no DPS, as one over at 0 s.
 */
export const gainsOf = (
  moduleIds: readonly string[],
  dps: number | undefined,
  without: readonly (number | undefined)[],
): ReadonlyMap<string, string> =>
  new Map(
    moduleIds.flatMap((id, index) => {
      const less = without[index];
      if (dps === undefined || less === undefined || less <= 0) return [];
      return [[id, formatBonus(dps / less - 1)]];
    }),
  );

const SIDE_LABELS = { exilus: 'Exilus', arcane: 'Arcane' } as const;

/** "Slot 3", "Exilus" or "Arcane", as the grid names them. */
export const slotLabel = (slot: SlotId) =>
  typeof slot === 'number' ? `Slot ${String(slot + 1)}` : SIDE_LABELS[slot];

/** The polarity Forma gave each slot, by its id as text: `none` where it took the slot's away. */
export type SlotPolarities = Readonly<Partial<Record<string, Polarity | 'none'>>>;

export type SlotOptions = {
  readonly weapon: Weapon;
  readonly layout: Layout;
  readonly polarities: SlotPolarities;
  readonly library: Library;
  readonly gains: Gains;
  /** Every module the build sends the engine, of which a set's pieces are counted. */
  readonly modules: readonly ModuleInstance[];
};

/** The polarity a slot comes with on the weapon. */
const ownPolarityOf = (slot: SlotId, weapon: Weapon) => {
  if (slot === 'arcane') return undefined;
  return slot === 'exilus' ? weapon.exilusPolarity : weapon.polarities?.[slot];
};

/** A slot's polarity: the one Forma gave it, or else the weapon's own. */
export const polarityOf = (slot: SlotId, weapon: Weapon, polarities: SlotPolarities) => {
  const given = polarities[String(slot)];
  if (given === undefined) return ownPolarityOf(slot, weapon);
  return given === 'none' ? undefined : given;
};

/** The Forma the build used: one for each slot whose polarity isn't the weapon's own. */
export const formaOf = (slots: readonly SlotId[], weapon: Weapon, polarities: SlotPolarities) =>
  slots.filter((slot) => polarityOf(slot, weapon, polarities) !== ownPolarityOf(slot, weapon))
    .length;

/** The mod's set, with the pieces of it the build wears, as the engine counts them, and its boost. */
const setOf = (mod: Module, { library, modules }: SlotOptions) => {
  const set = mod.set === undefined ? undefined : library.sets.get(mod.set);
  if (set === undefined) return undefined;
  const worn = modules.filter(({ moduleId }) => library.modules.get(moduleId)?.set === set.id);
  const { pieces, boost } = set;
  return { equipped: Math.min(worn.length, pieces), pieces, ...(boost !== undefined && { boost }) };
};

/** The module in a slot at its rank, with what it adds where that is known, and its set. */
const equippedIn = (slot: SlotId, options: SlotOptions) => {
  const instance = inSlot(options.layout, slot);
  const mod = instance === undefined ? undefined : options.library.modules.get(instance.moduleId);
  if (instance === undefined || mod === undefined) return undefined;
  const gain = options.gains.byId.get(mod.id);
  const set = setOf(mod, options);
  return {
    mod,
    rank: instance.rank ?? 0,
    ...(gain === undefined ? {} : { gain }),
    ...(options.gains.isPending === true && { isGainPending: true }),
    ...(set === undefined ? {} : { set }),
  };
};

/** A slot as the grid shows it: the weapon's polarity there, and its mod at its rank and gain. */
export const slotStateOf = (slot: SlotId, options: SlotOptions): SlotState => {
  const polarity = polarityOf(slot, options.weapon, options.polarities);
  const equipped = equippedIn(slot, options);
  return {
    ...(polarity === undefined ? {} : { polarity }),
    ...(equipped === undefined ? {} : { equipped }),
  };
};

/** The mod slots, without the exilus and the arcane. */
export const MOD_SLOTS = SLOT_IDS.filter((slot) => typeof slot === 'number');

/** Every slot as the grid shows it, the one the picker fills next marked. */
export const gridOf = (options: SlotOptions, next: SlotId | undefined) => {
  const stateOf = (slot: SlotId) => ({
    ...slotStateOf(slot, options),
    ...(slot === next && { isNext: true as const }),
  });
  return {
    weapon: options.weapon,
    slots: MOD_SLOTS.map(stateOf),
    exilus: stateOf('exilus'),
    arcane: stateOf('arcane'),
  };
};
