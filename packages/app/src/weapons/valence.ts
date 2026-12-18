import type { Attack } from '@abacus/data/schema/attack';
import type { Progenitor } from '@abacus/data/schema/progenitor';
import type { Weapon } from '@abacus/data/schema/weapon';

import type { Option } from '@/ui/options';

/** The elements a Lich's, Sister's or Coda's bonus can be (BIBLE §14, the wiki's Kuva Weapons). */
const ELEMENTS = [
  ['impact', 'Impact'],
  ['heat', 'Heat'],
  ['cold', 'Cold'],
  ['electricity', 'Electricity'],
  ['toxin', 'Toxin'],
  ['magnetic', 'Magnetic'],
  ['radiation', 'Radiation'],
] as const;

export type ValenceElement = (typeof ELEMENTS)[number][0];

/** No bonus: a weapon that can carry one has none until the build sets it. */
export const NO_ELEMENT = 'none';

/** A bonus starts at the most Valence Fusion gives. */
export const DEFAULT_SHARE = 0.6;

/** A Kuva, Tenet or Coda weapon, which can carry a bonus element: the engine's `canCarryProgenitor`. */
export const carriesValence = ({ valence, progenitor }: Weapon) =>
  valence === true || progenitor !== undefined;

/** Each element, which its label's mark shows, after None where the weapon has no bonus of its own. */
export const valenceOptionsOf = (weapon: Weapon): readonly Option[] => [
  ...(weapon.progenitor === undefined ? [{ id: NO_ELEMENT, label: 'None' }] : []),
  ...ELEMENTS.map(([id, label]) => ({ id, label })),
];

export const isValenceElement = (id: string): id is ValenceElement =>
  ELEMENTS.some(([element]) => element === id);

/** The attack's own damage by type, and the bonus as base damage of its element (BIBLE §14). */
export const withBonusDamage = (
  damage: Attack['damage'],
  progenitor: Progenitor | undefined,
): Attack['damage'] => {
  if (progenitor === undefined) return damage;
  const own = Object.values(damage).reduce((total, amount) => total + amount, 0);
  const { element, pct } = progenitor;
  return { ...damage, [element]: (damage[element] ?? 0) + pct * own };
};

/** A firing mode's own damage by type, an Incarnon form's too, with the bonus: what its rows start from. */
export const ownDamageOf = (weapon: Weapon, attackId: string, progenitor?: Progenitor) => {
  const attacks = [...weapon.attacks, ...(weapon.incarnon?.attacks ?? [])];
  return withBonusDamage(attacks.find(({ id }) => id === attackId)?.damage ?? {}, progenitor);
};
