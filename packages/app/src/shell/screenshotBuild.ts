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

import { type Build, withSlots, withWeapon } from './builds';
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

const SLOTS: readonly (readonly [SlotId, string])[] = [
  ...Array.from({ length: MOD_SLOTS }, (_, at) => [at, `Slot ${String(at + 1)}`] as const),
  ['exilus', 'Exilus'],
  ['arcane', 'Arcane'],
];

export type ReviewRow = {
  readonly label: string;
  readonly now: string;
  readonly read: string;
  /** Read as the closest name, not letter for letter. */
  readonly isUnsure: boolean;
};

const NONE = '—';

/** What the build has and what was read, the weapon then slot by slot, for the player to check. */
export const reviewOf = (build: Build, read: ReadBuild, library: Library): readonly ReviewRow[] => {
  const nameOf = (moduleId: string) => library.modules.get(moduleId)?.name ?? moduleId;
  const weapon = library.weapons.get(build.build.weaponId)?.name ?? build.build.weaponId;
  const slotRow = ([slot, label]: readonly [SlotId, string]) => {
    const now = build.slots[String(slot)];
    const found = read.slots.find((each) => each.slot === slot);
    return {
      label,
      now: now === undefined ? NONE : `${nameOf(now.moduleId)}, rank ${String(now.rank)}`,
      read:
        found === undefined
          ? NONE
          : `${found.item.name}, rank ${String(found.item.rank?.max ?? 0)}`,
      isUnsure: found?.isExact === false,
    };
  };
  const weaponRow = {
    label: 'Weapon',
    now: weapon,
    read: read.weapon?.item.name ?? weapon,
    isUnsure: read.weapon?.isExact === false,
  };
  return [weaponRow, ...SLOTS.map(slotRow)];
};
