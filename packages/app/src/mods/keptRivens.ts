import type { Module } from '@abacus/data/schema/module';
import type { Weapon } from '@abacus/data/schema/weapon';

import { rivenWeaponName } from './rivenDraft';

const LIST = new Intl.ListFormat('en', { type: 'conjunction' });

const FOR_GOOD = "This can't be undone.";

/** The user's rivens as the manager lists them, by name, which starts with the weapon's. */
export const byName = (rivens: readonly Module[]): readonly Module[] =>
  [...rivens].sort((a, b) => a.name.localeCompare(b.name, 'en'));

/**
 * What deleting a riven does, named as the build tabs name the builds it is on: "It comes off
 * 2 builds: A · Felarx and C · Felarx crit. This can't be undone." (ABA-493).
 */
export const deletionText = (builds: readonly string[]) => {
  if (builds.length === 0) return FOR_GOOD;
  const count = builds.length === 1 ? '1 build' : `${String(builds.length)} builds`;
  return `It comes off ${count}: ${LIST.format(builds)}. ${FOR_GOOD}`;
};

/** The builds a riven edited is on, beside its dialog's title: "On A · Felarx" (ABA-510). */
export const onBuildsText = (builds: readonly string[]) =>
  builds.length === 0 ? undefined : `On ${LIST.format(builds)}`;

const fits = ({ compat }: Module, weapon: Weapon) =>
  compat.slots.includes(weapon.slot) &&
  (compat.classes ?? []).join() === weapon.class.join() &&
  compat.families?.[0] === weapon.family;

/**
 * The weapon a kept riven was made for, which it doesn't record (ABA-510): of those it fits, the
 * one whose name its own starts with, the longest, as a Braton Vandal's riven is not a Braton's.
 * A Felarx and a Felarx Prime make the same riven, so either is it.
 */
export const weaponOfRiven = (weapons: Iterable<Weapon>, riven: Module) =>
  [...weapons]
    .filter((weapon) => fits(riven, weapon) && riven.name.startsWith(`${rivenWeaponName(weapon)} `))
    .sort((a, b) => rivenWeaponName(b).length - rivenWeaponName(a).length)[0];
