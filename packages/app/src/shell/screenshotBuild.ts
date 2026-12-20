/**
 * A build read off a screenshot of the arsenal (ABA-109): the weapon's name, if it is there, and
 * each mod's and the arcane's, matched to the library's word by word (`namesIn`), a letter in five
 * off at most, wherever OCR put them; then put in their slots by where they are (`slotted`), and a
 * melee weapon's stance in its own. Ranks aren't read: each goes in at its max.
 */
import type { Library } from '@abacus/data/load/library';
import type { Module } from '@abacus/data/schema/module';
import type { Stance } from '@abacus/data/schema/stance';
import type { Weapon } from '@abacus/data/schema/weapon';

import { namedStancesOf } from '@/melee/meleeSetup';
import { withStance } from '@/melee/meleeWrites';
import { fits } from '@/mods/fits';
import type { Layout } from '@/mods/layout';
import { type Found, namesIn } from '@/ocr/namesIn';
import type { ReadWord } from '@/ocr/words';

import { type Build, withSlots } from './builds';
import { type Slotted, slotted } from './screenshotSlots';
import { withWeapon } from './withWeapon';

export type Reading<Item> = {
  readonly item: Item;
  /** Read letter for letter; else the closest name, which the review marks. */
  readonly isExact: boolean;
};

export type ReadBuild = {
  /** Another weapon than the build's, where its name was read. */
  readonly weapon?: Reading<Weapon>;
  /** A melee weapon's stance, where one was read. */
  readonly stance?: Reading<Stance>;
  readonly slots: readonly Slotted[];
  /** The slot of a riven the player hasn't saved, which is left empty. */
  readonly riven?: number;
  /** Mods and arcanes read that don't fit the weapon: another's, most likely. */
  readonly unfit: readonly Module[];
};

const KINDS: ReadonlySet<string> = new Set(['mod', 'arcane', 'riven']);

type Named = {
  readonly name: string;
  readonly module?: Module;
  readonly weapon?: Weapon;
  readonly stance?: Stance;
};

/** Everything a name in the arsenal can be. */
const namedIn = (library: Library): readonly Named[] => [
  ...[...library.modules.values()]
    .filter(({ kind }) => KINDS.has(kind))
    .map((module) => ({ name: module.name, module })),
  ...[...library.weapons.values()].map((weapon) => ({ name: weapon.name, weapon })),
  ...[...library.stances.values()].map((stance) => ({ name: stance.name, stance })),
];

/** The names read of one kind, each as what it names. */
const only = <Kind extends 'module' | 'weapon' | 'stance'>(
  found: readonly Found<Named>[],
  kind: Kind,
) =>
  found.flatMap((each) => {
    const item = each.item[kind];
    return item === undefined ? [] : [{ ...each, item }];
  });

/**
 * The weapon read that the most mods read fit, where any fits more than the build's does or as many
 * (ABA-354): noise can spell another's name. None where it is the build's: a riven's name starts with
 * its weapon's base name, so "Sicarus" on a Sicarus Prime's riven keeps the Sicarus Prime.
 */
const weaponOf = (
  found: readonly Reading<Weapon>[],
  modules: readonly Reading<Module>[],
  current: Weapon,
) => {
  const fitting = (weapon: Weapon) => modules.filter(({ item }) => fits(item, weapon)).length;
  const [best] = [...found].sort((a, b) => fitting(b.item) - fitting(a.item));
  if (best === undefined || current.name.startsWith(best.item.name)) return undefined;
  return fitting(best.item) < fitting(current) ? undefined : best;
};

/** The weapon, stance and mods a screenshot's words name, for the weapon read or else the build's. */
export const buildIn = (
  words: readonly ReadWord[],
  library: Library,
  current: Weapon,
): ReadBuild => {
  const found = namesIn(words, namedIn(library));
  const modules = only(found, 'module');
  const weapon = weaponOf(only(found, 'weapon'), modules, current);
  const on = weapon?.item ?? current;
  const named = namedStancesOf({ weapon: on, stances: [...library.stances.values()] });
  const stance = only(found, 'stance').find(({ item }) => named.includes(item));
  return {
    ...(weapon === undefined ? {} : { weapon }),
    ...(stance === undefined ? {} : { stance }),
    ...slotted({
      weapon: on,
      mods: modules.filter(({ item }) => fits(item, on)),
      stance,
      words,
      fitting: [...library.modules.values()].filter(
        (item) => item.kind === 'mod' && fits(item, on),
      ),
    }),
    unfit: modules.flatMap(({ item }) => (fits(item, on) ? [] : [item])),
  };
};

/** A melee build with the stance read in its slot, or none; a gun's as it is. */
const stanced = (build: Build['build'], read: ReadBuild, library: Library) => {
  const weapon = library.weapons.get(build.weaponId);
  if (weapon?.melee === undefined) return build;
  const modes = weapon.attacks.map(({ id, name }) => ({ attackId: id, name }));
  const stances = [...library.stances.values()];
  return withStance(build, read.stance?.item.id, { weapon, stances, modes });
};

/** The build replaced by what was read: its weapon, if another, its stance, and every slot at max rank. */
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
  return withSlots({ ...start, build: stanced(start.build, read, library) }, slots);
};
