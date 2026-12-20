import { must } from '@abacus/data/assert';
import type { Attack } from '@abacus/data/schema/attack';
import type { Weapon } from '@abacus/data/schema/weapon';
import { firedAttacks } from '@abacus/data/schema/weaponAttacks';

import { asTennokai, isHeavy } from '@/build/combo';
import type { Loadout } from '@/build/loadout';

/** The attacks a player can fire (`firedAttacks`), or its first where none is. */
export const firingModes = ({ attacks }: Weapon): readonly Attack[] => {
  const modes = firedAttacks(attacks);
  return modes.length > 0 ? modes : [must(attacks[0], 'The schema requires an attack')];
};

/** An attack as each of its hits: one that repeats, each after the last by its `every` (ABA-463). */
const hitsOf = (attack: Attack): readonly Attack[] => {
  const { repeats, explosionDelay = 0 } = attack;
  if (repeats === undefined) return [attack];
  const later = Array.from({ length: repeats.count - 1 }, (_, index) => ({
    ...attack,
    explosionDelay: explosionDelay + (index + 1) * repeats.every,
  }));
  return [attack, ...later];
};

/** An attack, and everything it sets off, each once, or as often as it repeats. */
export const withLinked = (first: Attack, { attacks }: Weapon): readonly Attack[] => {
  const chain = [first];
  for (const { linkedAttacks = [] } of chain) {
    const next = attacks.filter(({ id }) => linkedAttacks.includes(id));
    chain.push(...next.filter((attack) => !chain.includes(attack)).flatMap(hitsOf));
  }
  return chain;
};

/**
 * An attack and what it sets off before the next shot, `every` seconds later: what that shot ends,
 * a hit still to come of one that is out alone, isn't there (the Alternoxes' sphere, ABA-466).
 * shortcut: `every` is the mean, reloads shared out, where a fight has the longer gap of a reload.
 */
export const beforeNext = (first: Attack, weapon: Weapon, every: number): readonly Attack[] =>
  withLinked(first, weapon).filter(
    ({ untilNextShot, repeats, explosionDelay = 0 }) =>
      untilNextShot !== true || repeats === undefined || explosionDelay < every,
  );

/** What each reload throws as it starts, with everything that sets off (ABA-459). None: most weapons. */
export const reloadThrowsOf = (weapon: Weapon): readonly Attack[] =>
  weapon.attacks
    .filter(({ onReload }) => onReload === true)
    .flatMap((thrown) => withLinked(thrown, weapon));

/**
 * A heavy attack as a Tennokai one (BIBLE §12), on a loadout whose weapon has it so: each heavy hit
 * of it, its own and those it sets off (a dagger's second), keeps the counter and takes the tag.
 */
export const tennokaiHeavyOf = (loadout: Loadout, heavy: Attack) => {
  const chain = new Set(withLinked(heavy, loadout.weapon).map(({ id }) => id));
  const marked = (attack: Attack) =>
    chain.has(attack.id) && isHeavy(attack) ? asTennokai(attack) : attack;
  const weapon = { ...loadout.weapon, attacks: loadout.weapon.attacks.map(marked) };
  return { loadout: { ...loadout, weapon }, attack: marked(heavy) };
};

const hasHeavy = (attack: Attack, weapon: Weapon) => withLinked(attack, weapon).some(isHeavy);

/**
 * A rotation's heavy attack (BIBLE §12): the weapon's first firing mode with one in it, a heavy
 * attack or a glaive's throw, if the firing mode that swings has none.
 */
export const rotationHeavy = (weapon: Weapon, swing: Attack): Attack | undefined =>
  hasHeavy(swing, weapon)
    ? undefined
    : firingModes(weapon).find((attack) => hasHeavy(attack, weapon));

/**
 * A rotation's heavy attacks in the order a fight does them: its heavy attack and, where its class
 * has one, its second, which alternate (ABA-396). None if it has no heavy attack.
 */
export const rotationHeavies = (weapon: Weapon, swing: Attack): readonly Attack[] => {
  const first = rotationHeavy(weapon, swing);
  const second = weapon.attacks.find(({ id }) => id === weapon.melee?.secondHeavy);
  if (first === undefined) return [];
  return second === undefined || second === first ? [first] : [first, second];
};
