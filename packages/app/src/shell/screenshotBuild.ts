/**
 * A build read off a screenshot of the arsenal (ABA-109): the weapon's name and each mod's,
 * matched to the library's a letter in five off at most, a name that wraps read over two lines.
 * In reading order, the first 8 mods fill the slots, a ninth the exilus if it can go there, and an
 * arcane the arcane slot. Ranks aren't read: each goes in at its max.
 */
import type { Library } from '@abacus/data/load/library';
import type { Module } from '@abacus/data/schema/module';
import type { Weapon } from '@abacus/data/schema/weapon';

import { fits } from '@/mods/fits';
import type { Layout } from '@/mods/layout';
import type { SlotId } from '@/mods/slots';
import { closest } from '@/ocr/closest';

import { type Build, withSlots, withWeapon } from './builds';

export type Reading<Item> = {
  readonly item: Item;
  /** Read letter for letter; else the closest name, which the review marks. */
  readonly isExact: boolean;
};

export type ReadBuild = {
  readonly weapon?: Reading<Weapon>;
  readonly slots: readonly (Reading<Module> & { readonly slot: SlotId })[];
};

const MOD_SLOTS = 8;

/** Each line's match, or the line and the next together's, where a name wraps. */
const matchesIn = <Item extends { readonly name: string }>(
  lines: readonly string[],
  items: readonly Item[],
) =>
  lines.flatMap((line, at) => {
    const alone = closest(line, items);
    if (alone?.isExact === true) return [alone];
    const next = lines[at + 1];
    const wrapped = next === undefined ? undefined : closest(`${line} ${next}`, items);
    return [wrapped ?? alone ?? []].flat();
  });

const uniqueById = <Item extends { readonly id: string }>(readings: readonly Reading<Item>[]) =>
  readings.filter(
    ({ item }, at) => readings.findIndex((other) => other.item.id === item.id) === at,
  );

/** The mods in their slots: 8 in order, a ninth in the exilus, the first arcane in its slot. */
const slotted = (mods: readonly Reading<Module>[]): ReadBuild['slots'] => {
  const arcane = mods.find(({ item }) => item.kind === 'arcane');
  const rest = mods.filter(({ item }) => item.kind !== 'arcane');
  const exilus = rest.slice(MOD_SLOTS).find(({ item }) => item.exilus === true);
  return [
    ...rest.slice(0, MOD_SLOTS).map((read, slot) => ({ ...read, slot })),
    ...(exilus === undefined ? [] : [{ ...exilus, slot: 'exilus' as const }]),
    ...(arcane === undefined ? [] : [{ ...arcane, slot: 'arcane' as const }]),
  ];
};

/** The weapon and mods a screenshot's text names, for the weapon read or else the build's. */
export const buildIn = (text: string, library: Library, current: Weapon): ReadBuild => {
  const lines = text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 2);
  const [weapon] = matchesIn(lines, [...library.weapons.values()]);
  const on = weapon?.item ?? current;
  const modules = [...library.modules.values()].filter(
    (mod) => (mod.kind === 'mod' || mod.kind === 'arcane') && fits(mod, on),
  );
  const slots = slotted(uniqueById(matchesIn(lines, modules)));
  return { ...(weapon === undefined ? {} : { weapon }), slots };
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
