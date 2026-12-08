import type { LuaTable } from './lua';
import type { Mapped } from './overrides';
import type { Notes } from './read';
import { listAt, numberAt, slugOf, stringAt } from './read';
import { DIRECT_HIT_CHARGE, MELEE_FORM, MELEE_FORM_EXCEPTIONS } from './vocabulary';

type Fields = Readonly<Record<string, unknown>>;

/** The weapon's family, which an Incarnon Genesis fits every variant of (Torid, Prisma Obex). */
const familyOf = (weapon: LuaTable) =>
  slugOf(stringAt(weapon, 'Family') ?? stringAt(weapon, 'Name') ?? '');

const isFormItself = (attack: LuaTable) =>
  numberAt(attack, 'IncarnonCharges') !== undefined ||
  (stringAt(attack, 'AttackName') ?? '').startsWith('Incarnon');

/** A gun's form attacks: those with Incarnon charges or named so, and those they set off. */
export const isFormAttack = (attack: LuaTable, all: readonly LuaTable[]): boolean => {
  if (isFormItself(attack)) return true;
  const parent = numberAt(attack, 'AttackParentIndex');
  const parentAttack = all.find((each) => numberAt(each, 'AttackIndex') === parent);
  return parentAttack !== undefined && isFormItself(parentAttack);
};

/** A form's evolutions are written by a person, in an override (ABA-157). */
const formOf = (attacks: readonly Fields[], charge: Fields) => ({
  incarnon: { attacks, charge, evolutions: [] },
});

/**
 * The weapon once its overrides apply: a form whose evolutions no override gives is left out, with
 * a note, so a weapon that only takes an Incarnon Genesis (Braton) stays as it is until a person
 * writes them.
 */
export const withWrittenForm = (weapon: Mapped, notes: Notes): Mapped => {
  const { incarnon, ...rest } = weapon;
  const evolutions: unknown =
    typeof incarnon === 'object' && incarnon !== null
      ? Reflect.get(incarnon, 'evolutions')
      : undefined;
  if (!Array.isArray(evolutions) || evolutions.length > 0) return weapon;
  notes.add('Incarnon', 'left out until an override gives its evolutions');
  return rest;
};

/**
 * A gun's form (BIBLE §14): its gauge fills by `IncarnonChargeGain` a hit up to the form's
 * `IncarnonCharges`, on weak point hits, or on direct hits for the Angstrum and Torid (the wiki's
 * Incarnon page).
 */
export const gunFormOf = (
  gun: LuaTable,
  { form, attacks }: { readonly form: readonly LuaTable[]; readonly attacks: readonly Fields[] },
) => {
  const first = form[0];
  if (first === undefined) return {};
  const charge = {
    source: DIRECT_HIT_CHARGE.includes(familyOf(gun)) ? 'directHit' : 'weakPointHit',
    perHit: numberAt(gun, 'IncarnonChargeGain'),
    max: numberAt(first, 'IncarnonCharges'),
  };
  return formOf(attacks, charge);
};

/** An Incarnon melee weapon's own form, as its `Traits` say (Innodem); a Genesis's is its weapon's. */
export const isIncarnonMelee = (weapon: LuaTable): boolean =>
  listAt(weapon, 'Traits').includes('Incarnon');

/**
 * A melee form (BIBLE §14): a heavy attack at 6x turns it on for 180 s, but for those the wiki's
 * Incarnon page names. One whose duration the weapon data gives otherwise is a note. A form with no
 * attacks of its own (a Genesis's) is a note too, since our forms have one.
 */
export const meleeFormOf = (weapon: LuaTable, attacks: readonly Fields[], notes: Notes) => {
  const given = numberAt(weapon, 'IncarnonDuration');
  if (attacks.length === 0) {
    if (given !== undefined) notes.add('Incarnon', 'a form with no attacks of its own');
    return {};
  }
  const { combo, duration } = { ...MELEE_FORM, ...MELEE_FORM_EXCEPTIONS[familyOf(weapon)] };
  if (given !== undefined && given !== duration) notes.add('IncarnonDuration', given);
  return formOf(attacks, { source: 'heavyAtCombo', combo, duration });
};
