import type { LibraryFile } from '@abacus/data/load/readItems';

import { rivenIdIn } from './rivenIds';
import { idOf, itemsIn, itemsWhere, mergedFiles, renamedIn } from './userFiles';

/**
 * The user's items a share link carries (ABA-286): those its builds use. An id is named where it is
 * a string anywhere in them, a riven in a slot or a buff's module alike.
 */
export const usedIn = (value: unknown, files: readonly LibraryFile[]) => {
  const json = JSON.stringify(value);
  return itemsWhere(files, (id) => typeof id === 'string' && json.includes(JSON.stringify(id)));
};

/** "user:x-2", or the next number none of the ids has. */
const freeId = (id: string, taken: ReadonlySet<unknown>) => {
  let count = 2;
  while (taken.has(`${id}-${String(count)}`)) count += 1;
  return `${id}-${String(count)}`;
};

/** What an item is alike by: a riven by what makes it, its name aside (ABA-509), the rest by all. */
const likenessOf = (item: unknown) => rivenIdIn(item) ?? JSON.stringify(item);

/**
 * A link's items beside the player's own: one they have alike is theirs already, and one of an id
 * of theirs with other stats comes in under a new id, which the link's builds are renamed to.
 */
export const besideOwn = (own: readonly LibraryFile[], carried: readonly LibraryFile[]) => {
  const mine = new Map(itemsIn(own).map((item) => [idOf(item), likenessOf(item)]));
  const renamed = new Map<string, string>();
  for (const item of itemsIn(carried)) {
    const id = idOf(item);
    const kept = mine.get(id);
    if (typeof id === 'string' && kept !== undefined && kept !== likenessOf(item))
      renamed.set(id, freeId(id, new Set([...mine.keys(), ...renamed.values()])));
  }
  const files = carried.map(({ path, text }) => ({ path, text: renamedIn(text, renamed) }));
  return { files: mergedFiles(own, files), renamed };
};
