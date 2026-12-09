import type { Module } from '@abacus/data/schema/module';
import type { Weapon } from '@abacus/data/schema/weapon';

/** Any of them will do, if any are asked for. */
const hasAny = <T>(asked: readonly T[] | undefined, has: readonly T[]) =>
  asked === undefined || asked.some((entry) => has.includes(entry));

/** A module fits a weapon of one of its slots, and of a class and tag it asks for, if it asks. */
export const fits = ({ compat }: Module, { slot, class: classes, compatTags = [] }: Weapon) =>
  compat.slots.includes(slot) && hasAny(compat.classes, classes) && hasAny(compat.tags, compatTags);
