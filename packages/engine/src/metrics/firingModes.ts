import { must } from '@abacus/data/assert';
import type { Attack } from '@abacus/data/schema/attack';
import type { Weapon } from '@abacus/data/schema/weapon';

import { asTennokai, isHeavy } from '@/build/combo';
import type { Loadout } from '@/build/loadout';

/**
 * The attacks a player can fire. The others are set off by one of these (a grenade's explosion),
 * thrown by a reload (the Catabolysts' grenade), or swung in the weapon's own combo (Verdilac's wave).
 */
export const firingModes = ({ attacks }: Weapon): readonly Attack[] => {
  const linked = new Set(attacks.flatMap(({ linkedAttacks = [] }) => linkedAttacks));
  const modes = attacks.filter(
    ({ id, onReload, inCombo }) => !linked.has(id) && onReload !== true && inCombo !== true,
  );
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
