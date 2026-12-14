import type { Module } from '@abacus/data/schema/module';
import type { Weapon } from '@abacus/data/schema/weapon';

/** Any of them will do, if any are asked for. */
const hasAny = <T>(asked: readonly T[] | undefined, has: readonly T[]) =>
  asked === undefined || asked.some((entry) => has.includes(entry));

/** A module fits a weapon of one of its slots, and of a class, tag and family it asks for, if it asks. */
export const fits = ({ compat }: Module, weapon: Weapon) =>
  compat.slots.includes(weapon.slot) &&
  hasAny(compat.classes, weapon.class) &&
  hasAny(compat.tags, weapon.compatTags ?? []) &&
  hasAny(compat.families, weapon.family === undefined ? [] : [weapon.family]);
