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

/**
 * Of a family and a weapon it names, if it names any, and none it rules out: a riven's family, an
 * augment's variants, Split Flights' bows but the Lenz.
 */
const isNamed = ({ families, weapons, exceptWeapons = [] }: Module['compat'], weapon: Weapon) =>
  hasAny(families, weapon.family === undefined ? [] : [weapon.family]) &&
  hasAny(weapons, [weapon.id]) &&
  !exceptWeapons.includes(weapon.id);

/** Its base magazine is the least it asks for, if it asks, or it takes the mod anyway (Synth Charge's page). */
const holdsEnough = (
  { minMagazine = 0, anyMagazine = [] }: Module['compat'],
  { id, ammo }: Weapon,
) => (ammo?.magazine ?? 0) >= minMagazine || anyMagazine.includes(id);

/**
 * A gun's bonus that reaches a shot a melee weapon sends, as its effects' tags say: Arcane Arachne on
 * a Tenet Grigori, whose Energy Disk takes universal bonuses alone (ABA-479).
 */
const reachesSent = ({ effects }: Module, { slot, attacks }: Weapon) =>
  slot === 'melee' &&
  attacks.some(({ flags }) => flags?.includes('universalDamage')) &&
  effects.some(({ filter }) => filter?.attackTags?.includes('universalDamage'));

/**
 * A module fits a weapon of one of its slots, or one it reaches a sent shot of, and of a class, tag, family and id it asks for, if it
 * asks, but an id it rules out, whose every firing mode has a trigger it asks for, and whose base magazine holds the least
 * it asks for, if it asks.
 */
export const fits = (module: Module, weapon: Weapon) => {
  const { compat } = module;
  return (
    (compat.slots.includes(weapon.slot) || reachesSent(module, weapon)) &&
    hasAny(compat.classes, weapon.class) &&
    hasAny(compat.tags, weapon.compatTags ?? []) &&
    isNamed(compat, weapon) &&
    firesOnly(compat.triggers, weapon) &&
    holdsEnough(compat, weapon)
  );
};
