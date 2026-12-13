import type { LuaTable } from './lua';
import { listAt } from './read';

/** The `Traits` of a Lich's, a Sister's and a Coda's weapons, which carry a bonus element. */
const VALENCE_TRAITS: readonly unknown[] = ['Kuva Lich', 'Tenet', 'Technocyte Coda'];

/** A Kuva, Tenet or Coda weapon can carry a bonus element, which the build sets (BIBLE §14). */
export const valenceOf = (weapon: LuaTable) =>
  listAt(weapon, 'Traits').some((trait) => VALENCE_TRAITS.includes(trait))
    ? { valence: true as const }
    : {};
