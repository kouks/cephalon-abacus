import type { Attack } from '@/schema/attack';
import type { ModuleAttack } from '@/schema/moduleAttack';
import type { ModuleInstance } from '@/schema/scenario';
import type { Weapon } from '@/schema/weapon';

import type { Library } from './library';

const linkedIn = (attacks: readonly Attack[]) =>
  new Set(attacks.flatMap(({ linkedAttacks = [] }) => linkedAttacks));

/** The attacks with one a module gives: beside the one it is made from, or in its place. */
const withOne = (
  attacks: readonly Attack[],
  { from, flags = [], ...change }: ModuleAttack,
): readonly Attack[] => {
  const given = attacks.map((attack): Attack | undefined =>
    attack.id === from
      ? { ...attack, ...change, flags: [...(attack.flags ?? []), ...flags] }
      : undefined,
  );
  if (change.id !== undefined) return [...attacks, ...given.filter((each) => each !== undefined)];
  const changed = attacks.map((attack, index) => given[index] ?? attack);
  const [before, after] = [linkedIn(attacks), linkedIn(changed)];
  return changed.filter(({ id }) => !before.has(id) || after.has(id));
};

/** A weapon with the attacks these modules give it: Wild Frenzy's, Sentient Barrage's (ABA-535). */
export const withModuleAttacks = (
  weapon: Weapon,
  instances: readonly ModuleInstance[],
  { modules }: Pick<Library, 'modules'>,
): Weapon => {
  const given = instances.flatMap(({ moduleId }) => modules.get(moduleId)?.attacks ?? []);
  return given.length === 0
    ? weapon
    : { ...weapon, attacks: given.reduce(withOne, weapon.attacks) };
};
