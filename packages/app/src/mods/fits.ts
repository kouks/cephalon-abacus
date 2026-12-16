import type { Attack } from '@abacus/data/schema/attack';
import type { Module } from '@abacus/data/schema/module';
import type { Weapon } from '@abacus/data/schema/weapon';
import { firedAttacks } from '@abacus/data/schema/weaponAttacks';

/** Any of them will do, if any are asked for. */
const hasAny = <T>(asked: readonly T[] | undefined, has: readonly T[]) =>
  asked === undefined || asked.some((entry) => has.includes(entry));

/** Every attack it fires, its Incarnon form's too, has a trigger asked for (the Cannonades' pages). */
const firesOnly = (asked: readonly Attack['trigger'][] | undefined, weapon: Weapon) =>
  asked === undefined ||
  firedAttacks([...weapon.attacks, ...(weapon.incarnon?.attacks ?? [])]).every(({ trigger }) =>
    asked.includes(trigger),
  );

/** Of a family and a weapon it names, if it names any: a riven's family, an augment's variants. */
const isNamed = ({ families, weapons }: Module['compat'], { id, family }: Weapon) =>
  hasAny(families, family === undefined ? [] : [family]) && hasAny(weapons, [id]);

/** Its base magazine is at least the least it asks for, if it asks (Synth Charge's page). */
const holdsAtLeast = (least: number | undefined, { ammo }: Weapon) =>
  least === undefined || (ammo?.magazine ?? 0) >= least;

/**
 * A module fits a weapon of one of its slots, and of a class, tag, family and id it asks for, if it
 * asks, whose every firing mode has a trigger it asks for, and whose base magazine holds the least
 * it asks for, if it asks.
 */
export const fits = ({ compat }: Module, weapon: Weapon) =>
  compat.slots.includes(weapon.slot) &&
  hasAny(compat.classes, weapon.class) &&
  hasAny(compat.tags, weapon.compatTags ?? []) &&
  isNamed(compat, weapon) &&
  firesOnly(compat.triggers, weapon) &&
  holdsAtLeast(compat.minMagazine, weapon);
