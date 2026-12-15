import type { Mapped } from './overrides';
import { applyOverride } from './overrides';
import type { Note } from './read';

type Fields = Readonly<Record<string, unknown>>;

/** Where the schema found a fault, `attacks.2.trigger`, and what. */
type Issue = { readonly path: readonly PropertyKey[]; readonly message: string };

/** What a note on a firing mode left out starts with: it keeps no weapon out (ABA-289). */
export const LEFT_OUT = 'leftOut';

const idOf = (attack: Fields) => String(attack['id']);
const nameOf = (attack: Fields) => String(attack['name']);

const linksOf = (attack: Fields | undefined): readonly string[] => {
  const links = attack?.['linkedAttacks'];
  return Array.isArray(links) ? links.map(String) : [];
};

/** Each firing mode, by its attacks' ids: an attack no other sets off, and all it sets off. */
export const modesOf = (attacks: readonly Fields[]): readonly (readonly string[])[] => {
  const byId = new Map(attacks.map((attack) => [idOf(attack), attack]));
  const setOff = new Set(attacks.flatMap(linksOf));
  const treeOf = (id: string, seen: Set<string>): readonly string[] => {
    if (seen.has(id) || !byId.has(id)) return [];
    seen.add(id);
    return [id, ...linksOf(byId.get(id)).flatMap((child) => treeOf(child, seen))];
  };
  return attacks
    .filter((attack) => !setOff.has(idOf(attack)))
    .map((attack) => treeOf(idOf(attack), new Set()));
};

const attackAt = (weapon: Mapped, [where, index]: readonly PropertyKey[]) =>
  where === 'attacks' && typeof index === 'number' ? weapon.attacks[index] : undefined;

/** The ids of the attacks a note or the schema finds fault with. */
const notedIds = (weapon: Mapped, notes: readonly Note[], issues: readonly Issue[]) => {
  const onAttack = weapon.attacks.filter((attack) =>
    notes.some(({ field }) => field.startsWith(`${nameOf(attack)}.`)),
  );
  const failed = issues.flatMap(({ path }): readonly Fields[] => {
    const attack = attackAt(weapon, path);
    return attack === undefined ? [] : [attack];
  });
  return new Set([...onAttack, ...failed].map(idOf));
};

/**
 * Whether an attack with no ammo cost has no parent either: something sets it off that the wiki
 * doesn't name, so no firing mode can be said to be whole without it (Opticor's AoE, ABA-289). One an
 * override leaves out, with its reason, keeps nothing out (Paracyst's harpoon, ABA-436).
 */
const hasUnplaced = (weapon: Mapped, notes: readonly Note[]) =>
  weapon.attacks.some((attack) =>
    notes.some(({ field }) => field === `${nameOf(attack)}.AmmoCost`),
  );

/** A weapon without its firing modes that have a fault, and the names of the attacks left out. */
export type Trimmed = { readonly weapon: Mapped; readonly leftOut: readonly string[] };

/**
 * The weapon with only the firing modes that map in full, so an odd alt fire doesn't keep its
 * primary fire out (ABA-289). As it is where every mode maps, where its first mode, the primary
 * fire, doesn't, or where an attack can't be placed in a mode.
 */
export const withModesThatMap = (
  weapon: Mapped,
  notes: readonly Note[],
  issues: readonly Issue[],
): Trimmed => {
  const noted = notedIds(weapon, notes, issues);
  const modes = modesOf(weapon.attacks);
  const faulty = modes.filter((mode) => mode.some((id) => noted.has(id)));
  if (faulty.length === 0 || faulty.includes(modes[0] ?? []) || hasUnplaced(weapon, notes)) {
    return { weapon, leftOut: [] };
  }
  const omitAttacks = faulty.flat();
  const leftOut = weapon.attacks.filter((attack) => omitAttacks.includes(idOf(attack)));
  const override = { weapon: idOf(weapon), reason: 'left out', omitAttacks };
  return { weapon: applyOverride(weapon, override), leftOut: leftOut.map(nameOf) };
};

/** The schema's faults on the attacks left out, as notes on them: `Uncharged Shot.schema.trigger`. */
export const faultsOn = (weapon: Mapped, issues: readonly Issue[], leftOut: readonly string[]) =>
  issues.flatMap(({ path, message }) => {
    const attack = attackAt(weapon, path);
    if (attack === undefined || !leftOut.includes(nameOf(attack))) return [];
    return [{ field: `${nameOf(attack)}.schema.${path.slice(2).map(String).join('.')}`, message }];
  });

/** Its notes, those on the attacks left out marked so, and a note on each attack left out. */
export const markedLeftOut = (
  weapon: string,
  notes: readonly Note[],
  leftOut: readonly string[],
) => [
  ...notes.map((note) =>
    leftOut.some((name) => note.field.startsWith(`${name}.`))
      ? { ...note, field: `${LEFT_OUT}.${note.field}` }
      : note,
  ),
  ...leftOut.map((name) => ({ weapon, field: `${LEFT_OUT}.${name}`, value: '"its firing mode"' })),
];
