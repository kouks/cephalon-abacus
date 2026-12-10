import type { Library } from '@abacus/data/load/library';
import type { Polarity } from '@abacus/data/schema/module';
import type { Weapon } from '@abacus/data/schema/weapon';

import { formatBonus } from '@/format/numbers';
import { inSlot, type Layout } from '@/mods/layout';
import type { SlotKind } from '@/mods/problems';
import type { SlotId, SlotState } from '@/mods/slots';

/** Each module's gain in words, by its id: the build's burst DPS over the build's without it. */
export type Gains = ReadonlyMap<string, string>;

/** "+165%" for each of the build's modules, from its burst DPS and that without each in turn. */
export const gainsOf = (
  moduleIds: readonly string[],
  burst: number,
  without: readonly number[],
): Gains =>
  new Map(
    moduleIds.flatMap((id, index) => {
      const less = without[index];
      return less === undefined || less <= 0 ? [] : [[id, formatBonus(burst / less - 1)]];
    }),
  );

export const kindOf = (slot: SlotId): SlotKind => (typeof slot === 'number' ? 'mod' : slot);

const SIDE_LABELS = { exilus: 'Exilus', arcane: 'Arcane' } as const;

/** "Slot 3", "Exilus" or "Arcane", as the grid names them. */
export const slotLabel = (slot: SlotId) =>
  typeof slot === 'number' ? `Slot ${String(slot + 1)}` : SIDE_LABELS[slot];

/** The polarity Forma gave each slot, by its id as text: `none` where it took the slot's away. */
export type SlotPolarities = Readonly<Partial<Record<string, Polarity | 'none'>>>;

type SlotOptions = {
  readonly weapon: Weapon;
  readonly layout: Layout;
  readonly polarities: SlotPolarities;
  readonly library: Library;
  readonly gains: Gains;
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

/** The module in a slot at its rank, with what it adds where that is known. */
const equippedIn = (slot: SlotId, { layout, library, gains }: SlotOptions) => {
  const instance = inSlot(layout, slot);
  const mod = instance === undefined ? undefined : library.modules.get(instance.moduleId);
  if (instance === undefined || mod === undefined) return undefined;
  const gain = gains.get(mod.id);
  return { mod, rank: instance.rank ?? 0, ...(gain === undefined ? {} : { gain }) };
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
