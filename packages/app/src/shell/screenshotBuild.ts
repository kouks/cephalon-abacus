/**
 * A build read off a screenshot of the arsenal (ABA-109): the weapon's name, if it is there, and
 * each mod's and the arcane's, matched to the library's word by word (`namesIn`), a letter in five
 * off at most, wherever OCR put them; then put in their slots by where they are (`slotted`). Ranks
 * aren't read: each goes in at its max.
 */
import type { Library } from '@abacus/data/load/library';
import type { Module } from '@abacus/data/schema/module';
import type { Weapon } from '@abacus/data/schema/weapon';

import { fits } from '@/mods/fits';
import type { Layout } from '@/mods/layout';
import type { SlotId } from '@/mods/slots';
import { namesIn } from '@/ocr/namesIn';
import type { ReadWord } from '@/ocr/words';

import { type Build, withSlots } from './builds';
import { withWeapon } from './withWeapon';
import { MOD_SLOTS, type Slotted, slotted } from './screenshotSlots';

export type Reading<Item> = {
  readonly item: Item;
  /** Read letter for letter; else the closest name, which the review marks. */
  readonly isExact: boolean;
};

export type ReadBuild = {
  /** Another weapon than the build's, where its name was read. */
  readonly weapon?: Reading<Weapon>;
  readonly slots: readonly Slotted[];
  /** Mods and arcanes read that don't fit the weapon: another's, most likely. */
  readonly unfit: readonly Module[];
};

const KINDS: ReadonlySet<string> = new Set(['mod', 'arcane', 'riven']);

type Named = { readonly name: string; readonly module?: Module; readonly weapon?: Weapon };

/**
 * The weapon read, unless it is the build's: a riven's name starts with its weapon's base name, so
 * "Sicarus" on a Sicarus Prime's riven keeps the Sicarus Prime.
 */
const weaponOf = (found: readonly Reading<Weapon>[], current: Weapon) => {
  const [read] = found;
  return read === undefined || current.name.startsWith(read.item.name) ? undefined : read;
};

/** The weapon and mods a screenshot's words name, for the weapon read or else the build's. */
export const buildIn = (
  words: readonly ReadWord[],
  library: Library,
  current: Weapon,
): ReadBuild => {
  const items: readonly Named[] = [
    ...[...library.modules.values()]
      .filter(({ kind }) => KINDS.has(kind))
      .map((module) => ({ name: module.name, module })),
    ...[...library.weapons.values()].map((weapon) => ({ name: weapon.name, weapon })),
  ];
  const found = namesIn(words, items);
  const weapon = weaponOf(
    found.flatMap(({ item, isExact }) =>
      item.weapon === undefined ? [] : [{ item: item.weapon, isExact }],
    ),
    current,
  );
  const on = weapon?.item ?? current;
  const modules = found.flatMap((each) =>
    each.item.module === undefined ? [] : [{ ...each, item: each.item.module }],
  );
  return {
    ...(weapon === undefined ? {} : { weapon }),
    slots: slotted(modules.filter(({ item }) => fits(item, on))),
    unfit: modules.flatMap(({ item }) => (fits(item, on) ? [] : [item])),
  };
};

/** The build replaced by what was read: its weapon, if another, and every slot at max rank. */
export const importedBuild = (build: Build, read: ReadBuild, library: Library): Build => {
  const weapon = read.weapon?.item;
  const start =
    weapon === undefined || weapon.id === build.build.weaponId
      ? build
      : withWeapon(build, weapon, library);
  const slots: Layout = Object.fromEntries(
    read.slots.map(({ slot, item }) => [
      String(slot),
      { moduleId: item.id, rank: item.rank?.max ?? 0 },
    ]),
  );
  return withSlots(start, slots);
};

/** Each slot's label, in ModGrid's order: the eight mods, then the arcane over the exilus. */
const SLOTS: readonly (readonly [SlotId, string])[] = [
  ...Array.from({ length: MOD_SLOTS }, (_, at) => [at, `Slot ${String(at + 1)}`] as const),
  ['arcane', 'Arcane'],
  ['exilus', 'Exilus'],
];

/** A slot as read, for the player to check: its mod, or none (ABA-371). */
export type ReviewTile = {
  /** "Slot 1", as ModGrid names it. */
  readonly label: string;
  readonly item?: Module;
  /** Read letter for letter; else the closest name, which the review marks. */
  readonly isExact: boolean;
};

/** What was read, slot by slot, in ModGrid's order. */
export const tilesOf = (read: ReadBuild): readonly ReviewTile[] =>
  SLOTS.map(([slot, label]) => {
    const found = read.slots.find((each) => each.slot === slot);
    return found === undefined
      ? { label, isExact: true }
      : { label, item: found.item, isExact: found.isExact };
  });
