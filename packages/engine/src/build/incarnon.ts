import { must } from '@abacus/data/assert';
import type { Library } from '@abacus/data/load/library';
import { withModuleAttacks } from '@abacus/data/load/moduleAttacks';
import type { Attack } from '@abacus/data/schema/attack';
import type { Module } from '@abacus/data/schema/module';
import type { Scenario } from '@abacus/data/schema/scenario';
import type { Weapon } from '@abacus/data/schema/weapon';

const formAttack = (attack: Attack): Attack => ({
  ...attack,
  flags: [...(attack.flags ?? []), 'incarnon'],
});

type Wielding = Pick<Scenario['build'], 'weaponId' | 'modules'>;

/**
 * The scenario's weapon with the attacks its mods give it, and its Incarnon form's beside its own,
 * flagged `incarnon`, so the metrics give the form's firing mode too and its perks can filter on it
 * (BIBLE §14).
 */
export const findWeapon = (library: Library, { weaponId, modules }: Wielding): Weapon => {
  const own = must(library.weapons.get(weaponId), `No weapon "${weaponId}"`);
  const weapon = withModuleAttacks(own, modules, library);
  const { incarnon } = weapon;
  if (incarnon === undefined) return weapon;
  return { ...weapon, attacks: [...weapon.attacks, ...incarnon.attacks.map(formAttack)] };
};

/** Each evolution choice of the weapon as a module, the choices of one tier excluding each other. */
const choicesOf = ({ id, incarnon }: Weapon): readonly Module[] =>
  (incarnon?.evolutions ?? []).flatMap(({ tier, choices }) =>
    choices.map((choice) => ({ ...choice, exclusiveGroup: `${id}-evolution-${String(tier)}` })),
  );

/**
 * The library's modules with the weapon's evolution choices, and the build's modules with the choices
 * it took, which equip as modules do: a choice the weapon lacks warns as an unknown module, and a
 * second of one tier as one of an exclusive group (BIBLE §14).
 */
export const withEvolutions = (
  { modules, evolutions = [] }: Scenario['build'],
  weapon: Weapon,
  library: Library,
) => ({
  modules: new Map([
    ...library.modules,
    ...choicesOf(weapon).map((each) => [each.id, each] as const),
  ]),
  instances: [...modules, ...evolutions.map((moduleId) => ({ moduleId }))],
});
