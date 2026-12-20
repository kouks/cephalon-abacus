import type { Module } from '@abacus/data/schema/module';
import type { Weapon } from '@abacus/data/schema/weapon';

import { SLOT_IDS } from '@/mods/layout';
import type { SlotId } from '@/mods/slots';
import { distance, isWordOf, lettersOf } from '@/ocr/closest';
import { type Found, nameWords } from '@/ocr/namesIn';
import type { ReadWord } from '@/ocr/words';

import { type Place, placesOf, type Spot } from './screenshotGrid';

export const MOD_SLOTS = 8;

export type Slotted = Found<Module> & { readonly slot: SlotId };

/** What was read of a weapon's arsenal: the mods that fit it, and the stance. */
export type Arsenal = {
  readonly weapon: Weapon;
  readonly mods: readonly Found<Module>[];
  readonly stance: Spot | undefined;
  /** Every word read, and every mod that fits the weapon, for the slots whose names didn't read whole. */
  readonly words: readonly ReadWord[];
  readonly fitting: readonly Module[];
};

type Slots = {
  readonly slots: readonly Slotted[];
  /** The slot of a riven the player hasn't saved, which is left empty: a weapon takes one. */
  readonly riven?: number;
};

/** Whether a word read is a name's in a slot that has one: a letter in three off, in a long word. */
const isNearly = (read: string, word: string) =>
  isWordOf(read, word) || (word.length > 5 && distance(read, word) <= word.length / 3);

/**
 * The mod a slot's words spell the most of, its art having taken the rest: more than half its name,
 * and more than of any other's.
 */
const mostSpelt = (words: readonly ReadWord[], fitting: readonly Module[]) => {
  const read = words.map(({ text }) => lettersOf(text));
  const [best, next] = fitting
    .map((item) => {
      const spelt = nameWords(item.name).filter((word) =>
        read.some((each) => isNearly(each, word)),
      );
      const letters = spelt.join('').length;
      return { item, letters: letters > lettersOf(item.name).length / 2 ? letters : 0 };
    })
    .sort((a, b) => b.letters - a.letters);
  return best === undefined || best.letters === (next?.letters ?? 0) ? undefined : best.item;
};

/** Whether a word is the weapon's name, which starts its riven's: "Pyrana" of a Pyrana Prime. */
const isWeaponWord = ({ text }: ReadWord, { name }: Weapon) =>
  nameWords(name).some((word) => word !== 'prime' && isWordOf(lettersOf(text), word));

/** What the words in slots with no mod read say is there: a riven, or a mod whose name is damaged. */
const inEmptySlots = (
  { words, weapon, fitting }: Arsenal,
  placeOf: (spot: Spot) => Place | undefined,
  taken: ReadonlyMap<SlotId, Slotted>,
): Slots => {
  const left = new Map<SlotId, readonly ReadWord[]>();
  for (const word of words) {
    const slot = placeOf(word);
    if (slot === undefined || slot === 'stance' || taken.has(slot)) continue;
    left.set(slot, [...(left.get(slot) ?? []), word]);
  }
  const [riven] = [...left].flatMap(([slot, read]) =>
    typeof slot === 'number' && read.some((word) => isWeaponWord(word, weapon)) ? [slot] : [],
  );
  const placed = new Set([...taken.values()].map(({ item }) => item.id));
  const free = fitting.filter(({ id }) => !placed.has(id));
  const slots = [...left].flatMap(([slot, read]) => {
    const can = slot === 'exilus' ? free.filter(({ exilus }) => exilus === true) : free;
    const item = slot === riven ? undefined : mostSpelt(read, can);
    const [first] = read;
    return item === undefined || first === undefined
      ? []
      : [{ ...first, item, isExact: false, slot }];
  });
  return riven === undefined ? { slots } : { slots, riven };
};

/**
 * The mods read in their slots, by where they are in the screenshot (ABA-109, ABA-354). Where there
 * are too few to say where the slots are, one under another, they take the first slots in turn.
 */
export const slotted = (arsenal: Arsenal): Slots => {
  const { stance, weapon } = arsenal;
  const arcane = arsenal.mods.find(({ item }) => item.kind === 'arcane');
  const mods = arsenal.mods.filter(({ item }) => item.kind !== 'arcane');
  const inArcane = arcane === undefined ? [] : [{ ...arcane, slot: 'arcane' as const }];
  const placeOf = placesOf({ mods, arcane, stance, isMelee: weapon.melee !== undefined });
  if (placeOf === undefined) {
    const down = [...mods].sort((a, b) => a.y - b.y).slice(0, MOD_SLOTS);
    return { slots: [...down.map((mod, slot) => ({ ...mod, slot })), ...inArcane] };
  }
  const placed = new Map<SlotId, Slotted>();
  for (const mod of mods) {
    const slot = placeOf(mod);
    if (slot !== undefined && slot !== 'stance' && !placed.has(slot))
      placed.set(slot, { ...mod, slot });
  }
  const rest = inEmptySlots(arsenal, placeOf, placed);
  const all = [...placed.values(), ...rest.slots, ...inArcane];
  return { ...rest, slots: SLOT_IDS.flatMap((id) => all.find(({ slot }) => slot === id) ?? []) };
};
