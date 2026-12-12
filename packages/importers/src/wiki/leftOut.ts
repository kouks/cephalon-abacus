import type { Weapon } from '@abacus/data/schema/weapon';

import { LEFT_OUT } from './firingModes';
import type { Note } from './read';

const unique = (words: readonly string[]) => [...new Set(words)];

/** The attack a note on a firing mode left out is on: `leftOut.Cube Explosion.Trigger`. */
const attackOf = ({ field }: Note) => field.slice(LEFT_OUT.length + 1).split('.')[0] ?? '';

/**
 * What `data:weapons` left out, a line each (ABA-289): each weapon it didn't write, with its notes,
 * and each it wrote without some firing modes, with those modes' attacks.
 */
export const leftOutLines = (
  written: readonly Pick<Weapon, 'name'>[],
  notes: readonly Note[],
): string[] => {
  const names = new Set(written.map(({ name }) => name));
  const byWeapon = Map.groupBy(notes, ({ weapon }) => weapon);
  return [...byWeapon].flatMap(([weapon, own]) => {
    if (!names.has(weapon)) {
      return [
        `${weapon}: ${unique(own.map(({ field, value }) => `${field} ${value}`)).join('; ')}`,
      ];
    }
    const modes = unique(own.filter(({ field }) => field.startsWith(`${LEFT_OUT}.`)).map(attackOf));
    return modes.length === 0 ? [] : [`${weapon}, written without ${modes.join(', ')}`];
  });
};
