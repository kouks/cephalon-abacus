import type { Attack } from '@/schema/attack';
import type { Module } from '@/schema/module';
import type { ModuleAttack } from '@/schema/moduleAttack';
import { rankShareOf } from '@/schema/rankShare';
import type { ModuleInstance } from '@/schema/scenario';
import type { Weapon } from '@/schema/weapon';

import type { Library } from './library';

const linkedIn = (attacks: readonly Attack[]) =>
  new Set(attacks.flatMap(({ linkedAttacks = [] }) => linkedAttacks));

/** An attack a module gives, at the share of its max rank the module is at. */
type Given = { readonly given: ModuleAttack; readonly share: number };

/** An explosion this wide, with the same damage everywhere. */
const blastOf = (radius: number): Pick<Attack, 'aoe'> =>
  radius > 0 ? { aoe: { radius, centerPct: 1, edgePct: 1 } } : {};

const isGiven = (attack: Attack | undefined): attack is Attack => attack !== undefined;

/** The attacks, some of which set off one a module gives. */
const settingOff = (attacks: readonly Attack[], by: readonly string[], id: string) =>
  attacks.map((attack) =>
    by.includes(attack.id)
      ? { ...attack, linkedAttacks: [...(attack.linkedAttacks ?? []), id] }
      : attack,
  );

/** The attacks with one a module gives: beside the one it is made from, or in its place. */
const withOne = (attacks: readonly Attack[], { given: one, share }: Given): readonly Attack[] => {
  const { from, flags = [], setOffBy = [], radiusShare = 0, repeats, ...change } = one;
  const madeFrom = (attack: Attack): Attack => ({
    ...attack,
    ...change,
    flags: [...(attack.flags ?? []), ...flags],
    ...blastOf((attack.aoe?.radius ?? 0) * radiusShare * share),
    ...(repeats && { repeats: { ...repeats, count: Math.round(repeats.count * share) } }),
  });
  const given = attacks.map((attack) => (attack.id === from ? madeFrom(attack) : undefined));
  if (change.id !== undefined) {
    const beside = given.filter(isGiven);
    return beside.length === 0 ? attacks : [...settingOff(attacks, setOffBy, change.id), ...beside];
  }
  const changed = attacks.map((attack, index) => given[index] ?? attack);
  const [before, after] = [linkedIn(attacks), linkedIn(changed)];
  return changed.filter(({ id }) => !before.has(id) || after.has(id));
};

const givenBy = (module: Module | undefined, at = Number.POSITIVE_INFINITY): readonly Given[] => {
  if (module?.attacks === undefined) return [];
  const share = rankShareOf(module, Math.min(at, module.rank?.max ?? 0));
  return module.attacks.map((given) => ({ given, share }));
};

/** A weapon with the attacks these modules give it: Wild Frenzy's, Sentient Barrage's (ABA-535). */
export const withModuleAttacks = (
  weapon: Weapon,
  instances: readonly ModuleInstance[],
  { modules }: Pick<Library, 'modules'>,
): Weapon => {
  const given = instances.flatMap(({ moduleId, rank }) => givenBy(modules.get(moduleId), rank));
  return given.length === 0
    ? weapon
    : { ...weapon, attacks: given.reduce(withOne, weapon.attacks) };
};
